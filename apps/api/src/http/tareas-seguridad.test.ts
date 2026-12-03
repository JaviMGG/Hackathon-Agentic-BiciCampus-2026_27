import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1 } from '../infra/db.js';

// Auditoría de seguridad de E4: #1 (GET /tareas solo para el OPERARIO, ADR-014) y #4 (tope de vehiculoIds).
// Usuarios semilla de E0: u1 USUARIO · u4 OPERARIO · u5 GESTOR.

let db: Database;
const AHORA = new Date('2026-12-01T09:10:00+01:00');
const app = () => createApp({ db, ahora: () => AHORA });

const cola = (usuarioId: string) => request(app()).get('/api/tareas').query({ usuarioId });

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES ('T-1', 'REPONER', 'ST-07', NULL, 4, 'ALTA', 'PENDIENTE', NULL, '2026-12-01T07:00:00.000Z', NULL)`,
  ).run();
});

describe('[seguridad-E4 #1] GET /api/tareas (ADR-014)', () => {
  it('el OPERARIO consulta la cola: 200', async () => {
    const res = await cola('u4');

    expect(res.status).toBe(200);
    expect((res.body as Array<{ id: string }>).map((t) => t.id)).toEqual(['T-1']);
  });

  it('un usuario inexistente → 422 PETICION_INVALIDA', async () => {
    const res = await cola('u99');

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ code: 'PETICION_INVALIDA', message: expect.any(String) });
  });

  it.each(['u1', 'u5'])('el usuario %s, que no es OPERARIO → 409 ROL_NO_AUTORIZADO sin datos de la cola', async (id) => {
    const res = await cola(id);

    expect(res.status).toBe(409);
    expect(res.body).toEqual({ code: 'ROL_NO_AUTORIZADO', message: expect.any(String) });
  });
});

describe('[seguridad-E4 #4] POST /api/tareas/:id/completar: vehiculoIds acotado a 16', () => {
  const ids = (n: number) => Array.from({ length: n }, (_, i) => `V-${i + 1}`);
  const completar = (vehiculoIds: string[]) =>
    request(app()).post('/api/tareas/T-1/completar').send({ usuarioId: 'u4', origenId: 'ST-01', vehiculoIds });

  it('17 vehículos → 422 PETICION_INVALIDA', async () => {
    const res = await completar(ids(17));

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ code: 'PETICION_INVALIDA', message: expect.any(String) });
  });

  it('16 vehículos pasan la validación del cuerpo (valor límite)', async () => {
    const res = await completar(ids(16));

    // La tarea no está asignada a u4: la decide el caso de uso, no zod.
    expect(res.body.code).not.toBe('PETICION_INVALIDA');
  });
});
