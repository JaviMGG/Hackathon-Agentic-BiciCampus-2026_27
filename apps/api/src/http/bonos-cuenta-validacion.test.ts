import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// Auditoría de seguridad E3 #1, #4 y #6: ramas de validación de POST /usuarios/:id/bonos y GET /usuarios/:id/cuenta
// (ADR-009: zod o usuario inexistente → 422 PETICION_INVALIDA; :id imposible → 404 NO_ENCONTRADO) y horizonte (ADR-014).
// Reloj fijo: martes 1-dic-2026, 09:10 Madrid.

let db: Database;
const AHORA = new Date('2026-12-01T09:10:00+01:00');
const app = () => createApp({ db, ahora: () => AHORA });

const contratar = (idRuta: string, cuerpo: Record<string, unknown>) =>
  request(app()).post(`/api/usuarios/${idRuta}/bonos`).send(cuerpo);
const cuenta = (idRuta: string, query: Record<string, string>) =>
  request(app()).get(`/api/usuarios/${idRuta}/cuenta`).query(query);
const numBonos = (usuarioId: string) =>
  (db.prepare('SELECT COUNT(*) AS n FROM bono WHERE usuario_id = ?').get(usuarioId) as { n: number }).n;

const VALIDO = { usuarioId: 'u1', tipo: 'PLUS', desde: '2026-12-01' };

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  sembrarE2(db);
});

describe('[seguridad-E3] POST /api/usuarios/:id/bonos: validación de entrada', () => {
  it.each<[string, Record<string, unknown>]>([
    ['tipo fuera del enum', { ...VALIDO, tipo: 'PREMIUM' }],
    ['fecha imposible 2026-02-30', { ...VALIDO, desde: '2026-02-30' }],
    ['fecha con otro formato', { ...VALIDO, desde: '01/12/2026' }],
    ['usuarioId ausente', { tipo: 'PLUS', desde: '2026-12-01' }],
    ['usuarioId mal formado', { ...VALIDO, usuarioId: 'u1; DROP TABLE bono' }],
    ['usuarioId demasiado largo', { ...VALIDO, usuarioId: 'u'.repeat(21) }],
    ['usuarioId inexistente', { ...VALIDO, usuarioId: 'u99' }],
  ])('%s → 422 PETICION_INVALIDA y no crea nada', async (_caso, cuerpo) => {
    const res = await contratar('u1', cuerpo);

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ code: 'PETICION_INVALIDA', message: expect.any(String) });
    expect(numBonos('u1')).toBe(0);
  });

  it(':id con formato imposible → 404 NO_ENCONTRADO', async () => {
    for (const id of ['u_1', 'u'.repeat(21)]) {
      const res = await contratar(id, VALIDO);
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ code: 'NO_ENCONTRADO', message: expect.any(String) });
    }
  });

  it('[ADR-014] desde a +61 días (31-ene-2027) → 422 FECHA_NO_PERMITIDA', async () => {
    const res = await contratar('u1', { ...VALIDO, desde: '2027-01-31' });

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ code: 'FECHA_NO_PERMITIDA', message: expect.any(String) });
    expect(numBonos('u1')).toBe(0);
  });

  it('[ADR-014] desde 9999-12-31 → 422 FECHA_NO_PERMITIDA', async () => {
    const res = await contratar('u1', { ...VALIDO, desde: '9999-12-31' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FECHA_NO_PERMITIDA');
    expect(numBonos('u1')).toBe(0);
  });

  it('[ADR-014] desde a +60 días (30-ene-2027) se acepta (valor límite)', async () => {
    const res = await contratar('u1', { ...VALIDO, desde: '2027-01-30' });

    expect(res.status).toBe(201);
    expect(res.body.bono).toMatchObject({ desde: '2027-01-30', hasta: '2027-02-28' });
  });
});

describe('[seguridad-E3] GET /api/usuarios/:id/cuenta: validación de entrada', () => {
  it.each<[string, Record<string, string>]>([
    ['usuarioId ausente', {}],
    ['usuarioId mal formado', { usuarioId: 'u1 OR 1=1' }],
    ['usuarioId demasiado largo', { usuarioId: 'u'.repeat(21) }],
  ])('%s → 422 PETICION_INVALIDA', async (_caso, query) => {
    const res = await cuenta('u1', query);

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ code: 'PETICION_INVALIDA', message: expect.any(String) });
  });

  it(':id con formato imposible → 404 NO_ENCONTRADO', async () => {
    for (const id of ['u_1', 'u'.repeat(21)]) {
      const res = await cuenta(id, { usuarioId: 'u1' });
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ code: 'NO_ENCONTRADO', message: expect.any(String) });
    }
  });
});
