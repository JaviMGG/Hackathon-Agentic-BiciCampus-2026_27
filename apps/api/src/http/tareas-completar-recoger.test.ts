import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1 } from '../infra/db.js';

// [US-29] Completar una tarea RECOGER o RECARGAR (CR2 W8; CR1 C7; E2 R9 estación llena).
// Reloj fijo: martes 1-dic-2026, 10:00 Madrid (CET = UTC+1) = 09:00Z. u4 es OPERARIO.

let db: Database;
const RELOJ = new Date(Date.UTC(2026, 11, 1, 9, 0));

function p001FueraDeEstacion() {
  db.prepare("UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01' WHERE id = 'P-001'").run();
}

function sembrarTarea(tipo: 'RECOGER' | 'RECARGAR', vehiculoId: string) {
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES ('T-1', ?, NULL, ?, NULL, 'BAJA', 'ASIGNADA', 'u4', '2026-12-01T07:00:00.000Z', NULL)`,
  ).run(tipo, vehiculoId);
}

const completar = (cuerpo: Record<string, unknown> = {}) =>
  request(createApp({ db, ahora: () => RELOJ })).post('/api/tareas/T-1/completar').send({ usuarioId: 'u4', ...cuerpo });

const estadoTarea = () => (db.prepare("SELECT estado FROM tarea WHERE id = 'T-1'").get() as { estado: string }).estado;
const vehiculo = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacion, zona_id AS zona, bateria FROM vehiculo WHERE id = ?').get(id) as {
    estado: string;
    estacion: string | null;
    zona: string | null;
    bateria: number | null;
  };

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
});

describe('[US-29] POST /api/tareas/:id/completar (RECOGER y RECARGAR)', () => {
  it('[US-29] CA1 completar RECOGER aplica CR1 C7', async () => {
    p001FueraDeEstacion();
    sembrarTarea('RECOGER', 'P-001');

    const res = await completar({ estacionId: 'ST-02' });

    expect(res.status).toBe(200);
    expect(estadoTarea()).toBe('HECHA');
    expect(vehiculo('P-001')).toMatchObject({ estado: 'DISPONIBLE', estacion: 'ST-02', zona: null });
  });

  it('[US-29] CA2 completar RECOGER en estación llena se rechaza', async () => {
    p001FueraDeEstacion();
    sembrarTarea('RECOGER', 'P-001');
    // ST-07 (capacidad 12) llena: 12 bicis AVERIADAS presentes.
    db.prepare("DELETE FROM vehiculo WHERE estacion_id = 'ST-07'").run();
    const insertar = db.prepare(
      "INSERT INTO vehiculo (id, tipo, estacion_id, zona_id, estado, bateria) VALUES (?, 'BICI', 'ST-07', NULL, 'AVERIADO', NULL)",
    );
    for (let i = 0; i < 12; i++) insertar.run(`X-ST-07-${i}`);

    const res = await completar({ estacionId: 'ST-07' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_LLENA');
    expect(estadoTarea()).toBe('ASIGNADA');
    expect(vehiculo('P-001')).toMatchObject({ estado: 'FUERA_DE_ESTACION', estacion: null, zona: 'Z-01' });
  });

  it('[US-29] CA3 completar RECARGAR pone la batería al 100 %', async () => {
    sembrarTarea('RECARGAR', 'P-018');

    const res = await completar();

    expect(res.status).toBe(200);
    expect(estadoTarea()).toBe('HECHA');
    expect(vehiculo('P-018').bateria).toBe(100);
  });
});
