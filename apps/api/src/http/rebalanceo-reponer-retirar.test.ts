import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1 } from '../infra/db.js';

// [US-24] Generar tareas de reposición y retirada (CR2 W2, W3, W6).
// Reloj fijo: martes 1-dic-2026, 09:00 Madrid (CET = UTC+1). Las tareas se leen de la tabla `tarea` (la cola es US-26).

type Tarea = { tipo: string; estacion_id: string; cantidad: number; prioridad: string; estado: string };

let db: Database;
const RELOJ = new Date(Date.UTC(2026, 11, 1, 8, 0));

/** Deja la estación con `reservables` bicis DISPONIBLES y `otros` bicis AVERIADAS (ocupan dock, no son reservables). */
function poblar(estacionId: string, reservables: number, otros = 0) {
  db.prepare('DELETE FROM vehiculo WHERE estacion_id = ?').run(estacionId);
  const insertar = db.prepare(
    "INSERT INTO vehiculo (id, tipo, estacion_id, zona_id, estado, bateria) VALUES (?, 'BICI', ?, NULL, ?, NULL)",
  );
  for (let i = 0; i < reservables; i++) insertar.run(`X-${estacionId}-D${i}`, estacionId, 'DISPONIBLE');
  for (let i = 0; i < otros; i++) insertar.run(`X-${estacionId}-A${i}`, estacionId, 'AVERIADO');
}

async function ejecutar() {
  const res = await request(createApp({ db, ahora: () => RELOJ })).post('/api/rebalanceo');
  expect(res.status).toBe(200);
}

const tareasDe = (estacionId: string, tipo: string) =>
  db
    .prepare('SELECT tipo, estacion_id, cantidad, prioridad, estado FROM tarea WHERE estacion_id = ? AND tipo = ?')
    .all(estacionId, tipo) as Tarea[];

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
});

describe('[US-24] Tareas REPONER y RETIRAR del proceso de rebalanceo', () => {
  it('[US-24] CA1 ST-07 con 2 reservables genera REPONER MEDIA', async () => {
    poblar('ST-07', 2);

    await ejecutar();

    expect(tareasDe('ST-07', 'REPONER')).toMatchObject([{ cantidad: 4, prioridad: 'MEDIA', estado: 'PENDIENTE' }]);
  });

  it('[US-24] CA2 ST-07 con 0 reservables genera REPONER ALTA', async () => {
    poblar('ST-07', 0);

    await ejecutar();

    expect(tareasDe('ST-07', 'REPONER')).toMatchObject([{ cantidad: 6, prioridad: 'ALTA' }]);
  });

  it('[US-24] CA3 con 3 reservables de 12 (25 % exacto) no se crea tarea', async () => {
    poblar('ST-07', 3);

    await ejecutar();

    expect(tareasDe('ST-07', 'REPONER')).toHaveLength(0);
  });

  it('[US-24] CA4 con 3 reservables de 14 sí genera tarea (valor exacto 3,5)', async () => {
    poblar('ST-02', 3);

    await ejecutar();

    expect(tareasDe('ST-02', 'REPONER')).toMatchObject([{ cantidad: 4 }]);
  });

  it('[US-24] CA5 con 4 reservables de 14 no se crea tarea', async () => {
    poblar('ST-02', 4);

    await ejecutar();

    expect(tareasDe('ST-02', 'REPONER')).toHaveLength(0);
  });

  it('[US-24] CA6 ST-02 con 1 dock libre genera RETIRAR MEDIA', async () => {
    poblar('ST-02', 8, 5); // 13 presentes, 1 dock libre

    await ejecutar();

    expect(tareasDe('ST-02', 'RETIRAR')).toMatchObject([{ cantidad: 3, prioridad: 'MEDIA', estado: 'PENDIENTE' }]);
  });

  it('[US-24] CA7 sin ningún dock libre la prioridad de RETIRAR es ALTA', async () => {
    poblar('ST-07', 6, 6); // 12 presentes, 0 docks libres

    await ejecutar();

    expect(tareasDe('ST-07', 'RETIRAR')).toMatchObject([{ cantidad: 3, prioridad: 'ALTA' }]);
  });

  it('[US-24] CA8 con 2 docks libres de 14 no se crea tarea RETIRAR', async () => {
    poblar('ST-02', 8, 4); // 12 presentes, 2 docks libres

    await ejecutar();

    expect(tareasDe('ST-02', 'RETIRAR')).toHaveLength(0);
  });

  it('[US-24] CA9 con docks libres igual al 10 % exacto no se crea tarea RETIRAR', async () => {
    db.prepare("INSERT INTO estacion (id, nombre, capacidad, activa) VALUES ('ST-20', 'Estación de prueba', 20, 1)").run();
    poblar('ST-20', 10, 8); // 18 presentes, 2 docks libres de 20

    await ejecutar();

    expect(tareasDe('ST-20', 'RETIRAR')).toHaveLength(0);
  });
});
