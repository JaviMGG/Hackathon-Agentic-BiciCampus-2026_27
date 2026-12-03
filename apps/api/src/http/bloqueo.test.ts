import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// [US-16] Bloquear al usuario tras dos excesos (E3 R5; E2 R3 USUARIO_BLOQUEADO).
// Se prueba a través del desbloqueo de US-6. Madrid: UTC+1 en nov y dic, UTC+2 en octubre.
// El instante de cada exceso es el `fin` del préstamo excedido.

let db: Database;

const desbloquear = (ahora: string) =>
  request(createApp({ db, ahora: () => new Date(ahora) }))
    .post('/api/vehiculos/B-001/desbloquear')
    .send({ usuarioId: 'u3' });

let seq = 0;
function excedidoDevueltoEl(fin: string) {
  seq += 1;
  const finMs = new Date(fin).getTime();
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
       inicio, fin, minutos, estado, excedido, importe_cent, recargo_cent, bono_aplicado)
     VALUES (?, ?, 'B-010', 'u3', 'ST-01', 'ST-01', ?, ?, NULL, 'FINALIZADO', 1, 600, 500, NULL)`,
  ).run(`X-${seq}`, `BC-X${seq}00`.slice(0, 7), new Date(finMs - 5 * 3_600_000).toISOString(), new Date(finMs).toISOString());
}

beforeEach(() => {
  seq = 0;
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  sembrarE2(db);
});

describe('[US-16] bloqueo por dos excesos en 30 días', () => {
  it('[US-16] CA1 un único exceso no bloquea', async () => {
    excedidoDevueltoEl('2026-11-02T10:00:00+01:00');

    const res = await desbloquear('2026-11-03T09:10:00+01:00');

    expect(res.status).toBe(201);
    expect(res.body.code).not.toBe('USUARIO_BLOQUEADO');
  });

  it('[US-16] CA2 dos excesos en 30 días bloquean 7 días', async () => {
    excedidoDevueltoEl('2026-11-02T10:00:00+01:00');
    excedidoDevueltoEl('2026-11-20T10:00:00+01:00');

    const res = await desbloquear('2026-11-25T09:10:00+01:00');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('USUARIO_BLOQUEADO');
  });

  it('[US-16] CA3 el bloqueo sigue vigente un minuto antes de los 7 días', async () => {
    excedidoDevueltoEl('2026-11-02T10:00:00+01:00');
    excedidoDevueltoEl('2026-11-20T10:00:00+01:00');

    const res = await desbloquear('2026-11-27T09:59:00+01:00');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('USUARIO_BLOQUEADO');
  });

  it('[US-16] CA4 el bloqueo ha terminado un minuto después de los 7 días', async () => {
    excedidoDevueltoEl('2026-11-02T10:00:00+01:00');
    excedidoDevueltoEl('2026-11-20T10:00:00+01:00');

    const res = await desbloquear('2026-11-27T10:01:00+01:00');

    expect(res.status).toBe(201);
    expect(res.body.code).not.toBe('USUARIO_BLOQUEADO');
  });

  it('[US-16] CA5 dos excesos separados por más de 30 días no bloquean', async () => {
    excedidoDevueltoEl('2026-10-01T10:00:00+02:00');
    excedidoDevueltoEl('2026-11-20T10:00:00+01:00');

    const res = await desbloquear('2026-11-21T09:10:00+01:00');

    expect(res.status).toBe(201);
    expect(res.body.code).not.toBe('USUARIO_BLOQUEADO');
  });
});
