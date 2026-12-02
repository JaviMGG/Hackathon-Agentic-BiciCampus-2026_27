import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1 } from '../infra/db.js';

// [US-25] Generar tareas de recogida y recarga (CR2 W4, W5, W6).
// Reloj fijo: martes 1-dic-2026, 09:00 Madrid (CET = UTC+1). Las tareas se leen de la tabla `tarea` (la cola es US-26).

type Tarea = { tipo: string; estacion_id: string | null; vehiculo_id: string; prioridad: string; estado: string };

let db: Database;
const RELOJ = new Date(Date.UTC(2026, 11, 1, 8, 0));

function fueraDeEstacion(id: string, zonaId: string) {
  db.prepare("UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = ? WHERE id = ?").run(zonaId, id);
}

function sembrarTarea(id: string, tipo: string, vehiculoId: string, estado: string) {
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES (?, ?, NULL, ?, NULL, 'BAJA', ?, ?, '2026-12-01T07:00:00.000Z', NULL)`,
  ).run(id, tipo, vehiculoId, estado, estado === 'ASIGNADA' ? 'u4' : null);
}

async function ejecutar() {
  const res = await request(createApp({ db, ahora: () => RELOJ })).post('/api/rebalanceo');
  expect(res.status).toBe(200);
}

const tareas = (tipo: string, vehiculoId: string) =>
  db
    .prepare('SELECT tipo, estacion_id, vehiculo_id, prioridad, estado FROM tarea WHERE tipo = ? AND vehiculo_id = ?')
    .all(tipo, vehiculoId) as Tarea[];

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
});

describe('[US-25] Tareas RECOGER y RECARGAR del proceso de rebalanceo', () => {
  it('[US-25] CA1 un vehículo FUERA_DE_ESTACION genera RECOGER BAJA', async () => {
    fueraDeEstacion('P-001', 'Z-01');

    await ejecutar();

    expect(tareas('RECOGER', 'P-001')).toMatchObject([{ estacion_id: null, prioridad: 'BAJA', estado: 'PENDIENTE' }]);
  });

  it('[US-25] CA2 P-018 con 19 % genera RECARGAR BAJA', async () => {
    await ejecutar();

    expect(tareas('RECARGAR', 'P-018')).toMatchObject([{ prioridad: 'BAJA', estado: 'PENDIENTE' }]);
  });

  it('[US-25] CA3 P-017 con 20 % no genera RECARGAR', async () => {
    await ejecutar();

    expect(tareas('RECARGAR', 'P-017')).toHaveLength(0);
  });

  it('[US-25] CA4 un patinete EN_USO con batería baja no genera RECARGAR', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL, bateria = 10 WHERE id = 'P-019'").run();

    await ejecutar();

    expect(tareas('RECARGAR', 'P-019')).toHaveLength(0);
  });

  it('[US-25] CA5 una bici (batería null) no genera RECARGAR', async () => {
    await ejecutar();

    expect(tareas('RECARGAR', 'B-001')).toHaveLength(0);
  });

  it('[US-25] CA6 se crea una RECOGER por cada vehículo fuera de estación', async () => {
    fueraDeEstacion('P-001', 'Z-01');
    fueraDeEstacion('B-001', 'Z-03');

    await ejecutar();

    const recoger = db.prepare("SELECT vehiculo_id FROM tarea WHERE tipo = 'RECOGER' ORDER BY vehiculo_id").all();
    expect(recoger).toEqual([{ vehiculo_id: 'B-001' }, { vehiculo_id: 'P-001' }]);
  });

  it('[US-25] CA7 no se duplica una RECOGER abierta del mismo vehículo', async () => {
    fueraDeEstacion('P-001', 'Z-01');
    sembrarTarea('T-1', 'RECOGER', 'P-001', 'PENDIENTE');

    await ejecutar();

    expect(tareas('RECOGER', 'P-001')).toHaveLength(1);
  });

  it('[US-25] CA8 no se duplica una RECARGAR abierta del mismo vehículo', async () => {
    sembrarTarea('T-1', 'RECARGAR', 'P-018', 'ASIGNADA');

    await ejecutar();

    expect(tareas('RECARGAR', 'P-018')).toHaveLength(1);
  });
});
