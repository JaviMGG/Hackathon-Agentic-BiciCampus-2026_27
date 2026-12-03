import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2, sembrarE4 } from '../infra/db.js';

// [US-19] Consultar la cola de incidencias (E4 R8, R10). Reloj fijo: martes 1-dic-2026, 09:10 Madrid (UTC+1).
// u1 USUARIO · u4 OPERARIO · u5 GESTOR. Semilla de E4: incidencia GRAVE de FRENOS sobre B-060, ABIERTA, del 29-nov-2026.

let db: Database;
const MARTES_0910 = new Date('2026-12-01T09:10:00+01:00');

const cola = (usuarioId: string, estado?: string) =>
  request(createApp({ db, ahora: () => MARTES_0910 }))
    .get('/api/incidencias')
    .query({ usuarioId, ...(estado ? { estado } : {}) });

let seq = 0;
function sembrarIncidencia(vehiculoId: string, tipo: string, estado: string, creadaEn: string) {
  seq += 1;
  const grave = ['FRENOS', 'PINCHAZO'].includes(tipo);
  db.prepare(
    `INSERT INTO incidencia (id, vehiculo_id, usuario_id, tipo, gravedad, descripcion, estado, creada_en, resuelta_en)
     VALUES (?, ?, 'u1', ?, ?, 'Descripción de prueba', ?, ?, NULL)`,
  ).run(`X-${seq}`, vehiculoId, tipo, grave ? 'GRAVE' : 'LEVE', estado, new Date(creadaEn).toISOString());
}

beforeEach(() => {
  seq = 0;
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  sembrarE2(db);
  sembrarE4(db);
});

describe('[US-19] GET /api/incidencias', () => {
  it('[US-19] CA1 un USUARIO no ve la cola', async () => {
    const res = await cola('u1');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-19] CA2 un GESTOR no ve la cola de incidencias del operario', async () => {
    const res = await cola('u5');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-19] CA3 el OPERARIO filtra la cola por estado', async () => {
    sembrarIncidencia('B-004', 'LUCES', 'EN_REPARACION', '2026-12-01T08:00:00+01:00');
    sembrarIncidencia('B-005', 'OTRO', 'RESUELTA', '2026-12-01T08:30:00+01:00');

    const res = await cola('u4', 'ABIERTA');

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0]).toMatchObject({ vehiculoId: 'B-060', estado: 'ABIERTA' });
  });

  it('[US-19] CA4 la cola ordena primero las GRAVE y luego por antigüedad', async () => {
    sembrarIncidencia('B-004', 'LUCES', 'ABIERTA', '2026-12-01T09:00:00+01:00');
    sembrarIncidencia('B-003', 'PINCHAZO', 'ABIERTA', '2026-12-01T09:05:00+01:00');

    const res = await cola('u4', 'ABIERTA');

    expect(res.status).toBe(200);
    expect((res.body as Array<{ vehiculoId: string }>).map((i) => i.vehiculoId)).toEqual(['B-060', 'B-003', 'B-004']);
  });
});
