import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1 } from '../infra/db.js';

// [US-28] Completar una tarea REPONER o RETIRAR (CR2 W8, W9; E2 R9 estación llena).
// Reloj fijo: martes 1-dic-2026, 10:00 Madrid (CET = UTC+1) = 09:00Z. u4 es OPERARIO.

let db: Database;
const RELOJ = new Date(Date.UTC(2026, 11, 1, 9, 0));

/** ST-07 sin sus vehículos de la semilla, con exactamente `n` bicis AVERIADAS presentes. */
function st07Con(n: number) {
  db.prepare("DELETE FROM vehiculo WHERE estacion_id = 'ST-07'").run();
  const insertar = db.prepare(
    "INSERT INTO vehiculo (id, tipo, estacion_id, zona_id, estado, bateria) VALUES (?, 'BICI', 'ST-07', NULL, 'AVERIADO', NULL)",
  );
  for (let i = 0; i < n; i++) insertar.run(`X-ST-07-${i}`);
}

function sembrarTarea(tipo: 'REPONER' | 'RETIRAR', estacionId: string, id = 'T-1') {
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES (?, ?, ?, NULL, 4, 'MEDIA', 'ASIGNADA', 'u4', '2026-12-01T07:00:00.000Z', NULL)`,
  ).run(id, tipo, estacionId);
}

const completar = (cuerpo: Record<string, unknown>, id = 'T-1') =>
  request(createApp({ db, ahora: () => RELOJ })).post(`/api/tareas/${id}/completar`).send({ usuarioId: 'u4', ...cuerpo });

const tarea = (id = 'T-1') => db.prepare('SELECT estado, hecha_en FROM tarea WHERE id = ?').get(id) as { estado: string; hecha_en: string | null };

const presentes = (estacionId: string) =>
  (db.prepare("SELECT COUNT(*) AS n FROM vehiculo WHERE estacion_id = ? AND estado IN ('DISPONIBLE','RESERVADO','AVERIADO')").get(estacionId) as { n: number }).n;

const bicis = (estacionId: string) =>
  (db.prepare("SELECT COUNT(*) AS n FROM vehiculo WHERE estacion_id = ? AND tipo = 'BICI'").get(estacionId) as { n: number }).n;

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
});

describe('[US-28] POST /api/tareas/:id/completar (REPONER y RETIRAR)', () => {
  it('[US-28] CA1 completar REPONER con 4 bicis de ST-01', async () => {
    st07Con(2);
    sembrarTarea('REPONER', 'ST-07');

    const res = await completar({ origenId: 'ST-01', vehiculoIds: ['B-001', 'B-002', 'B-003', 'B-004'] });

    expect(res.status).toBe(200);
    expect(tarea().estado).toBe('HECHA');
    expect(new Date(tarea().hecha_en as string).toISOString()).toBe(RELOJ.toISOString());
    expect(presentes('ST-07')).toBe(6);
    expect(bicis('ST-01')).toBe(6);
  });

  it('[US-28] CA2 completar RETIRAR mueve los vehículos fuera', async () => {
    st07Con(2);
    sembrarTarea('RETIRAR', 'ST-02');
    const antes = presentes('ST-02');

    const res = await completar({ destinoId: 'ST-07', vehiculoIds: ['B-011', 'B-012', 'B-013'] });

    expect(res.status).toBe(200);
    expect(tarea().estado).toBe('HECHA');
    expect(presentes('ST-02')).toBe(antes - 3);
    expect(presentes('ST-07')).toBe(5);
  });

  it('[US-28] CA3 destino sin docks suficientes', async () => {
    st07Con(11);
    sembrarTarea('REPONER', 'ST-07');

    const res = await completar({ origenId: 'ST-01', vehiculoIds: ['B-001', 'B-002'] });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_LLENA');
    expect(tarea().estado).toBe('ASIGNADA');
  });

  it('[US-28] CA4 con docks libres justos para todos se acepta', async () => {
    st07Con(11);
    sembrarTarea('REPONER', 'ST-07');

    const res = await completar({ origenId: 'ST-01', vehiculoIds: ['B-001'] });

    expect(res.status).toBe(200);
    expect(tarea().estado).toBe('HECHA');
    expect(presentes('ST-07')).toBe(12);
  });

  it('[US-28] CA5 hace falta al menos 1 vehículo', async () => {
    st07Con(2);
    sembrarTarea('REPONER', 'ST-07');

    const res = await completar({ origenId: 'ST-01', vehiculoIds: [] });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('VEHICULOS_INSUFICIENTES');
    expect(tarea().estado).toBe('ASIGNADA');
  });

  it('[US-28] CA6 un vehículo no DISPONIBLE se rechaza', async () => {
    st07Con(2);
    sembrarTarea('REPONER', 'ST-07');
    db.prepare("UPDATE vehiculo SET estado = 'RESERVADO' WHERE id = 'B-001'").run();

    const res = await completar({ origenId: 'ST-01', vehiculoIds: ['B-001'] });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(presentes('ST-07')).toBe(2);
    expect(tarea().estado).toBe('ASIGNADA');
  });

  it('[US-28] CA7 un vehículo que no está en la estación de origen se rechaza', async () => {
    st07Con(2);
    sembrarTarea('REPONER', 'ST-07');

    const res = await completar({ origenId: 'ST-01', vehiculoIds: ['B-011'] });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(tarea().estado).toBe('ASIGNADA');
  });

  it('[US-28] CA8 si fallan varias, se devuelve la primera de la tabla', async () => {
    st07Con(11);
    sembrarTarea('REPONER', 'ST-07');
    db.prepare("UPDATE vehiculo SET estado = 'RESERVADO' WHERE id = 'B-002'").run();

    const res = await completar({ origenId: 'ST-01', vehiculoIds: ['B-001', 'B-002'] });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(tarea().estado).toBe('ASIGNADA');
  });

  it('[US-28] CA9 completar un RETIRAR hacia una estación llena se rechaza', async () => {
    st07Con(12);
    sembrarTarea('RETIRAR', 'ST-02');

    const res = await completar({ destinoId: 'ST-07', vehiculoIds: ['B-011'] });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_LLENA');
    expect(tarea().estado).toBe('ASIGNADA');
  });
});
