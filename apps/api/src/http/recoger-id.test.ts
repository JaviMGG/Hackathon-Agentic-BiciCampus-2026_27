import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// Auditoría de seguridad de E2, hallazgo 1: el :id de /vehiculos/:id/recoger se valida con zod
// sin romper el orden de design (rol antes que existencia). u1 USUARIO · u4 OPERARIO (E0).

let db: Database;

const recoger = (vehiculoId: string, cuerpo: object) =>
  request(createApp({ db })).post(`/api/vehiculos/${vehiculoId}/recoger`).send(cuerpo);

const ID_IMPOSIBLE = 'P_017';
const ID_DEMASIADO_LARGO = 'P'.repeat(21);

beforeEach(() => {
  db = abrirBaseDeDatos();
  sembrarE1(db);
  sembrarE2(db);
});

describe('[seguridad-E2 #1] POST /api/vehiculos/:id/recoger con un id imposible', () => {
  it('a quien no es OPERARIO le responde ROL_NO_AUTORIZADO antes que 404', async () => {
    for (const id of [ID_IMPOSIBLE, ID_DEMASIADO_LARGO]) {
      const res = await recoger(id, { usuarioId: 'u1', estacionId: 'ST-01' });
      expect(res.status).toBe(409);
      expect(res.body).toEqual({ code: 'ROL_NO_AUTORIZADO', message: expect.any(String) });
    }
  });

  it('al OPERARIO le responde 404 NO_ENCONTRADO', async () => {
    for (const id of [ID_IMPOSIBLE, ID_DEMASIADO_LARGO]) {
      const res = await recoger(id, { usuarioId: 'u4', estacionId: 'ST-01' });
      expect(res.status).toBe(404);
      expect(res.body).toEqual({ code: 'NO_ENCONTRADO', message: expect.any(String) });
    }
  });

  it('un usuario inexistente sigue siendo 422 PETICION_INVALIDA', async () => {
    const res = await recoger(ID_IMPOSIBLE, { usuarioId: 'u99', estacionId: 'ST-01' });
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
  });
});
