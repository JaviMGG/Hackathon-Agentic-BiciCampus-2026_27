import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1 } from '../infra/db.js';

// [US-26] Consultar la cola de tareas (CR2 W6, ordenación).
// Las tareas se siembran directamente en la tabla `tarea` (la crea US-23). El operario es u4.

let db: Database;

function sembrarTarea(id: string, prioridad: string, creadaEn: string) {
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES (?, 'REPONER', 'ST-07', NULL, 4, ?, 'PENDIENTE', NULL, ?, NULL)`,
  ).run(id, prioridad, creadaEn);
}

async function cola(): Promise<string[]> {
  const res = await request(createApp({ db })).get('/api/tareas').query({ usuarioId: 'u4' });
  expect(res.status).toBe(200);
  return (res.body as Array<{ id: string }>).map((t) => t.id);
}

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
});

describe('[US-26] GET /api/tareas', () => {
  it('[US-26] CA1 la cola se ordena por prioridad', async () => {
    // Se insertan en orden distinto al esperado para que no valga el orden de inserción.
    sembrarTarea('T-1', 'BAJA', '2026-12-01T07:00:00.000Z');
    sembrarTarea('T-2', 'MEDIA', '2026-12-01T08:00:00.000Z');
    sembrarTarea('T-3', 'ALTA', '2026-12-01T09:00:00.000Z');

    expect(await cola()).toEqual(['T-3', 'T-2', 'T-1']);
  });

  it('[US-26] CA2 a igual prioridad, la más antigua va primero', async () => {
    sembrarTarea('T-1', 'MEDIA', '2026-12-01T08:00:00.000Z');
    sembrarTarea('T-2', 'MEDIA', '2026-12-01T07:00:00.000Z');

    expect(await cola()).toEqual(['T-2', 'T-1']);
  });
});
