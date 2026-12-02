import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1 } from '../infra/db.js';

// [US-23] Ejecutar el proceso de rebalanceo (CR2 W1, W5, W10).
// Cada test parte de la semilla de E1 sobre una base en memoria nueva y con el reloj inyectado.
// Las tareas se leen y se siembran directamente en la tabla `tarea` (la cola es US-26).

type Tarea = { id: string; tipo: string; estacion_id: string | null; vehiculo_id: string | null; estado: string };

let db: Database;
let reloj: Date;

/** Martes 1-dic-2026 a la hora local de Madrid (CET = UTC+1 en diciembre). */
function madrid(hora: number, minuto: number): Date {
  return new Date(Date.UTC(2026, 11, 1, hora - 1, minuto));
}

/** Deja ST-07 (capacidad 12) con exactamente `n` bicis reservables; el resto de sus vehículos, AVERIADOS. */
function st07ConReservables(n: number) {
  db.prepare("UPDATE vehiculo SET estado = 'AVERIADO' WHERE estacion_id = 'ST-07'").run();
  const bicis = ['B-051', 'B-052', 'B-053', 'B-054', 'B-055'].slice(0, n);
  for (const id of bicis) db.prepare("UPDATE vehiculo SET estado = 'DISPONIBLE' WHERE id = ?").run(id);
}

function sembrarTarea(id: string, estado: string, tipo = 'REPONER', estacionId = 'ST-07') {
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES (?, ?, ?, NULL, 4, 'MEDIA', ?, ?, '2026-12-01T07:00:00.000Z', ?)`,
  ).run(id, tipo, estacionId, estado, estado === 'ASIGNADA' ? 'u4' : null, estado === 'HECHA' ? '2026-12-01T07:30:00.000Z' : null);
}

const tareas = (where = '1 = 1'): Tarea[] =>
  db.prepare(`SELECT id, tipo, estacion_id, vehiculo_id, estado FROM tarea WHERE ${where} ORDER BY id`).all() as Tarea[];

const reponerSt07 = (estados: string[] = ['PENDIENTE', 'ASIGNADA']) =>
  tareas("tipo = 'REPONER' AND estacion_id = 'ST-07'").filter((t) => estados.includes(t.estado));

async function ejecutar() {
  const res = await request(createApp({ db, ahora: () => reloj })).post('/api/rebalanceo');
  expect(res.status).toBe(200);
  return res.body;
}

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  reloj = madrid(9, 0);
});

describe('[US-23] POST /api/rebalanceo', () => {
  it('[US-23] CA1 el proceso se ejecuta dentro de horario', async () => {
    st07ConReservables(2);

    await ejecutar();

    expect(reponerSt07()).toHaveLength(1);
    expect(reponerSt07()[0].estado).toBe('PENDIENTE');
  });

  it('[US-23] CA2 a las 06:59 no se ejecuta', async () => {
    reloj = madrid(6, 59);
    st07ConReservables(2);

    const cuerpo = await ejecutar();

    expect(cuerpo.ejecutado).toBe(false);
    expect(tareas()).toHaveLength(0);
  });

  it('[US-23] CA3 a las 07:00 sí se ejecuta', async () => {
    reloj = madrid(7, 0);
    st07ConReservables(2);

    await ejecutar();

    expect(reponerSt07()).toHaveLength(1);
  });

  it('[US-23] CA4 a las 22:01 no se ejecuta', async () => {
    reloj = madrid(22, 1);
    st07ConReservables(2);

    const cuerpo = await ejecutar();

    expect(cuerpo.ejecutado).toBe(false);
    expect(tareas()).toHaveLength(0);
  });

  it('[US-23] CA5 una estación inactiva no se evalúa', async () => {
    // ST-09 está inactiva y sin vehículos (0 reservables) en la semilla.
    await ejecutar();

    expect(tareas("estacion_id = 'ST-09'")).toHaveLength(0);
  });

  it('[US-23] CA6 dos ejecuciones seguidas no duplican tareas', async () => {
    st07ConReservables(2);

    await ejecutar();
    await ejecutar();

    expect(reponerSt07()).toHaveLength(1);
    const duplicadas = db
      .prepare(
        `SELECT tipo, estacion_id, vehiculo_id, COUNT(*) AS n FROM tarea
         WHERE estado IN ('PENDIENTE', 'ASIGNADA') GROUP BY tipo, estacion_id, vehiculo_id HAVING n > 1`,
      )
      .all();
    expect(duplicadas).toEqual([]);
  });

  it('[US-23] CA7 una tarea ASIGNADA también impide duplicar', async () => {
    st07ConReservables(2);
    sembrarTarea('T-1', 'ASIGNADA');

    await ejecutar();

    expect(tareas("tipo = 'REPONER' AND estacion_id = 'ST-07'")).toHaveLength(1);
  });

  it('[US-23] CA8 con la anterior HECHA se puede crear una nueva', async () => {
    st07ConReservables(2);
    sembrarTarea('T-1', 'HECHA');

    await ejecutar();

    const nuevas = reponerSt07(['PENDIENTE']);
    expect(nuevas).toHaveLength(1);
    expect(nuevas[0].id).not.toBe('T-1');
  });

  it('[US-23] CA9 una tarea PENDIENTE sin condición pasa a CANCELADA', async () => {
    st07ConReservables(4);
    sembrarTarea('T-1', 'PENDIENTE');

    await ejecutar();

    expect(tareas("id = 'T-1'")[0].estado).toBe('CANCELADA');
  });

  it('[US-23] CA10 una tarea ASIGNADA no se toca', async () => {
    st07ConReservables(4);
    sembrarTarea('T-1', 'ASIGNADA');

    await ejecutar();

    expect(tareas("id = 'T-1'")[0].estado).toBe('ASIGNADA');
  });

  it('[US-23] CA11 si la condición sigue, la tarea PENDIENTE se mantiene', async () => {
    st07ConReservables(2);
    sembrarTarea('T-1', 'PENDIENTE');

    await ejecutar();

    expect(tareas("id = 'T-1'")[0].estado).toBe('PENDIENTE');
    expect(reponerSt07()).toHaveLength(1);
  });

  it('[US-23] CA12 a las 22:00 sí se ejecuta', async () => {
    reloj = madrid(22, 0);
    st07ConReservables(2);

    await ejecutar();

    expect(reponerSt07()).toHaveLength(1);
  });
});
