import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// [US-14] Contratar un bono (E3 R6, R7, R8; ADR-004 y ADR-009).
// Reloj fijo: martes 1-dic-2026, 09:10 Madrid (CET = UTC+1). u1 sin bono, u2 con PLUS del 15-nov al 14-dic (E3).

let db: Database;
const MARTES_0910 = new Date('2026-12-01T09:10:00+01:00');

function contratar(idRuta: string, cuerpo: Record<string, unknown>) {
  return request(createApp({ db, ahora: () => MARTES_0910 })).post(`/api/usuarios/${idRuta}/bonos`).send(cuerpo);
}

const bonosDe = (usuarioId: string) =>
  db.prepare('SELECT tipo, desde, hasta FROM bono WHERE usuario_id = ? ORDER BY desde').all(usuarioId) as Array<{
    tipo: string;
    desde: string;
    hasta: string;
  }>;

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  sembrarE2(db);
  db.prepare("INSERT INTO bono (id, usuario_id, tipo, desde, hasta) VALUES ('BN-2', 'u2', 'PLUS', '2026-11-15', '2026-12-14')").run();
});

describe('[US-14] POST /api/usuarios/:id/bonos', () => {
  it('[US-14] CA1 contratar PLUS desde hoy crea un bono de 30 días', async () => {
    const res = await contratar('u1', { usuarioId: 'u1', tipo: 'PLUS', desde: '2026-12-01' });

    expect(res.status).toBe(201);
    expect(res.body.bono).toMatchObject({ tipo: 'PLUS', desde: '2026-12-01', hasta: '2026-12-30' });
    expect(bonosDe('u1')).toEqual([{ tipo: 'PLUS', desde: '2026-12-01', hasta: '2026-12-30' }]);
  });

  it('[US-14] CA2 una fecha de inicio anterior a hoy se rechaza', async () => {
    const res = await contratar('u1', { usuarioId: 'u1', tipo: 'PLUS', desde: '2026-11-30' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FECHA_NO_PERMITIDA');
    expect(bonosDe('u1')).toHaveLength(0);
  });

  it('[US-14] CA3 contratar un bono solapado con el vigente se rechaza', async () => {
    const res = await contratar('u2', { usuarioId: 'u2', tipo: 'BASICO', desde: '2026-12-10' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('BONO_YA_ACTIVO');
    expect(bonosDe('u2')).toHaveLength(1);
  });

  it('[US-14] CA4 un bono que empieza el día siguiente al fin del vigente no solapa', async () => {
    const res = await contratar('u2', { usuarioId: 'u2', tipo: 'BASICO', desde: '2026-12-15' });

    expect(res.status).toBe(201);
    expect(res.body.bono).toMatchObject({ tipo: 'BASICO', desde: '2026-12-15', hasta: '2027-01-13' });
  });

  it('[US-14] CA5 contratar un bono para otro usuario se rechaza', async () => {
    const res = await contratar('u1', { usuarioId: 'u2', tipo: 'PLUS', desde: '2026-12-01' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('NO_ES_TITULAR');
    expect(bonosDe('u1')).toHaveLength(0);
  });

  it('[US-14] CA6 si fallan varias reglas, se devuelve la primera de la tabla', async () => {
    const res = await contratar('u1', { usuarioId: 'u2', tipo: 'PLUS', desde: '2026-11-30' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FECHA_NO_PERMITIDA');
    expect(bonosDe('u1')).toHaveLength(0);
  });
});
