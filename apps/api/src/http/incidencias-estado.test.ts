import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2, sembrarE4 } from '../infra/db.js';

// [US-20] Avanzar el estado de una incidencia (E4 R8, R9). Reloj fijo: martes 1-dic-2026, 09:10 Madrid (UTC+1).
// u1 USUARIO · u4 OPERARIO · u5 GESTOR. La incidencia semilla (sembrarE4) es la GRAVE de FRENOS de B-060, ABIERTA.

let db: Database;
const MARTES_0910 = new Date('2026-12-01T09:10:00+01:00');

/** Id de la incidencia semilla de B-060. */
const incidenciaB060 = () => (db.prepare("SELECT id FROM incidencia WHERE vehiculo_id = 'B-060'").get() as { id: string }).id;
const estadoIncidencia = () =>
  (db.prepare("SELECT estado FROM incidencia WHERE vehiculo_id = 'B-060'").get() as { estado: string }).estado;
const estadoVehiculo = () => (db.prepare("SELECT estado FROM vehiculo WHERE id = 'B-060'").get() as { estado: string }).estado;

const cambiar = (usuarioId: string, estado: string) =>
  request(createApp({ db, ahora: () => MARTES_0910 })).patch(`/api/incidencias/${incidenciaB060()}`).send({ usuarioId, estado });

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  sembrarE2(db);
  sembrarE4(db);
});

describe('[US-20] PATCH /api/incidencias/:id', () => {
  it('[US-20] CA1 el OPERARIO toma una incidencia ABIERTA', async () => {
    const res = await cambiar('u4', 'EN_REPARACION');

    expect(res.status).toBe(200);
    expect(res.body.incidencia?.estado ?? res.body.estado).toBe('EN_REPARACION');
    expect(estadoIncidencia()).toBe('EN_REPARACION');
    expect(estadoVehiculo()).toBe('AVERIADO');
  });

  it('[US-20] CA2 saltar de ABIERTA a RESUELTA se rechaza', async () => {
    const res = await cambiar('u4', 'RESUELTA');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('TRANSICION_INVALIDA');
    expect(estadoIncidencia()).toBe('ABIERTA');
  });

  it('[US-20] CA3 volver de EN_REPARACION a ABIERTA se rechaza', async () => {
    db.prepare("UPDATE incidencia SET estado = 'EN_REPARACION' WHERE vehiculo_id = 'B-060'").run();

    const res = await cambiar('u4', 'ABIERTA');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('TRANSICION_INVALIDA');
    expect(estadoIncidencia()).toBe('EN_REPARACION');
  });

  it('[US-20] CA4 volver de RESUELTA a EN_REPARACION se rechaza', async () => {
    db.prepare("UPDATE incidencia SET estado = 'RESUELTA' WHERE vehiculo_id = 'B-060'").run();

    const res = await cambiar('u4', 'EN_REPARACION');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('TRANSICION_INVALIDA');
    expect(estadoIncidencia()).toBe('RESUELTA');
  });

  it('[US-20] CA5 un USUARIO no puede cambiar el estado de una incidencia', async () => {
    const res = await cambiar('u1', 'EN_REPARACION');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(estadoIncidencia()).toBe('ABIERTA');
  });

  it('[US-20] CA6 un GESTOR no puede cambiar el estado de una incidencia', async () => {
    const res = await cambiar('u5', 'EN_REPARACION');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(estadoIncidencia()).toBe('ABIERTA');
  });

  it('[US-20] CA7 si fallan varias reglas, se devuelve la primera de la tabla', async () => {
    const res = await cambiar('u1', 'RESUELTA');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(estadoIncidencia()).toBe('ABIERTA');
  });
});
