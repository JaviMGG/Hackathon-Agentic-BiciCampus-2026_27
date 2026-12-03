import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1 } from '../infra/db.js';

// [US-27] Tomar una tarea (CR2 W7). Usuarios semilla de E0: u4 OPERARIO, u1 USUARIO.
// Las tareas se siembran en la tabla `tarea` (la crea US-23).

let db: Database;

function sembrarTarea(id: string, estado: 'PENDIENTE' | 'ASIGNADA', asignadaA: string | null = null) {
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES (?, 'REPONER', 'ST-07', NULL, 4, 'MEDIA', ?, ?, '2026-12-01T07:00:00.000Z', NULL)`,
  ).run(id, estado, asignadaA);
}

const asignadas = (usuarioId: string, n: number) => {
  for (let i = 1; i <= n; i++) sembrarTarea(`A-${usuarioId}-${i}`, 'ASIGNADA', usuarioId);
};

const tomar = (id: string, usuarioId: string) =>
  request(createApp({ db })).post(`/api/tareas/${id}/tomar`).send({ usuarioId });

const tarea = (id: string) =>
  db.prepare('SELECT estado, asignada_a FROM tarea WHERE id = ?').get(id) as { estado: string; asignada_a: string | null };

const totalAsignadas = (usuarioId: string) =>
  (db.prepare("SELECT COUNT(*) AS n FROM tarea WHERE estado = 'ASIGNADA' AND asignada_a = ?").get(usuarioId) as { n: number }).n;

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
});

describe('[US-27] POST /api/tareas/:id/tomar', () => {
  it('[US-27] CA1 u4 toma una tarea PENDIENTE', async () => {
    sembrarTarea('T-1', 'PENDIENTE');

    const res = await tomar('T-1', 'u4');

    expect(res.status).toBe(200);
    expect(tarea('T-1')).toEqual({ estado: 'ASIGNADA', asignada_a: 'u4' });
  });

  it('[US-27] CA2 u4 con 2 tareas ASIGNADA puede tomar la tercera', async () => {
    asignadas('u4', 2);
    sembrarTarea('T-1', 'PENDIENTE');

    const res = await tomar('T-1', 'u4');

    expect(res.status).toBe(200);
    expect(tarea('T-1').estado).toBe('ASIGNADA');
    expect(totalAsignadas('u4')).toBe(3);
  });

  it('[US-27] CA3 u4 con 3 tareas ASIGNADA no puede tomar una cuarta', async () => {
    asignadas('u4', 3);
    sembrarTarea('T-1', 'PENDIENTE');

    const res = await tomar('T-1', 'u4');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('CUPO_OPERARIO');
    expect(tarea('T-1')).toEqual({ estado: 'PENDIENTE', asignada_a: null });
  });

  it('[US-27] CA4 un USUARIO no puede tomar tareas', async () => {
    sembrarTarea('T-1', 'PENDIENTE');

    const res = await tomar('T-1', 'u1');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(tarea('T-1')).toEqual({ estado: 'PENDIENTE', asignada_a: null });
  });

  it('[US-27] CA5 si fallan rol y cupo, se devuelve ROL_NO_AUTORIZADO', async () => {
    asignadas('u1', 3);
    sembrarTarea('T-1', 'PENDIENTE');

    const res = await tomar('T-1', 'u1');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(tarea('T-1').estado).toBe('PENDIENTE');
  });
});
