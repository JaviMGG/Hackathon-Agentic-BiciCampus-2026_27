import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, type Db } from '../infra/db.js';

// Reloj fijo: martes 1-dic-2026, 09:10 Europe/Madrid (= 08:10 UTC). ADR-007: la hora se inyecta.
const AHORA = new Date('2026-12-01T08:10:00Z');

type Estado = 'DISPONIBLE' | 'RESERVADO' | 'EN_USO' | 'AVERIADO';

function vehiculo(db: Db, id: string, tipo: 'BICI' | 'PATINETE', estado: Estado, bateria: number | null = null) {
  db.prepare('INSERT INTO vehiculo (id, tipo, estacion_id, zona_id, estado, bateria) VALUES (?, ?, NULL, NULL, ?, ?)')
    .run(id, tipo, estado, bateria);
}

function prestamoEnCurso(db: Db, usuarioId: string, vehiculoId: string) {
  db.prepare("INSERT INTO prestamo (id, vehiculo_id, usuario_id, estado) VALUES (?, ?, ?, 'EN_CURSO')")
    .run(`PR-${usuarioId}-${vehiculoId}`, vehiculoId, usuarioId);
}

function app(db: Db, opciones: { hora?: Date; bloqueados?: string[] } = {}) {
  const bloqueados = opciones.bloqueados ?? [];
  return createApp({
    db,
    reloj: () => opciones.hora ?? AHORA,
    bloqueado: (usuarioId: string) => bloqueados.includes(usuarioId),
  });
}

const reservar = (a: ReturnType<typeof createApp>, id: string, usuario = 'u1') =>
  request(a).post(`/api/vehiculos/${id}/reservar`).set('X-Usuario-Id', usuario);

const estadoDe = (db: Db, id: string) =>
  (db.prepare('SELECT estado FROM vehiculo WHERE id = ?').get(id) as { estado: string }).estado;

describe('endpoint: POST /api/vehiculos/:id/reservar (E2 R1–R6)', () => {
  let db: Db;

  beforeEach(() => {
    db = abrirBaseDeDatos(':memory:');
    vehiculo(db, 'B-001', 'BICI', 'DISPONIBLE');
    vehiculo(db, 'B-002', 'BICI', 'DISPONIBLE');
    vehiculo(db, 'B-060', 'BICI', 'AVERIADO');
    vehiculo(db, 'P-002', 'PATINETE', 'DISPONIBLE', 96);
    vehiculo(db, 'P-003', 'PATINETE', 'RESERVADO', 80);
    vehiculo(db, 'P-017', 'PATINETE', 'DISPONIBLE', 20);
    vehiculo(db, 'P-018', 'PATINETE', 'DISPONIBLE', 19);
  });

  it('[US-4] CA1 (E2.R1) Reservar a las 06:59 se rechaza', async () => {
    const res = await reservar(app(db, { hora: new Date('2026-12-01T05:59:00Z') }), 'B-001');

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ code: 'FUERA_DE_SERVICIO', message: expect.any(String) });
  });

  it('[US-4] CA2 (E2.R1) Reservar a las 07:00 se acepta (valor límite)', async () => {
    const res = await reservar(app(db, { hora: new Date('2026-12-01T06:00:00Z') }), 'B-001');

    expect(res.status).toBe(201);
    expect(estadoDe(db, 'B-001')).toBe('RESERVADO');
  });

  it('[US-4] CA3 (E2.R1) Reservar a las 22:01 se rechaza', async () => {
    const res = await reservar(app(db, { hora: new Date('2026-12-01T21:01:00Z') }), 'B-001');

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FUERA_DE_SERVICIO');
  });

  it('[US-4] CA4 (E2.R2) Reservar un vehículo averiado se rechaza', async () => {
    const res = await reservar(app(db), 'B-060');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-4] CA5 (E2.R2) Reservar un vehículo ya reservado por otro usuario se rechaza', async () => {
    const res = await reservar(app(db), 'P-003');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-4] CA6 (E2.R2, E2.R3) Si fallan R2 y R3, se devuelve la primera de la tabla', async () => {
    const res = await reservar(app(db, { bloqueados: ['u1'] }), 'B-060');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-4] CA7 (E2.R3) Un usuario bloqueado no puede reservar', async () => {
    const res = await reservar(app(db, { bloqueados: ['u1'] }), 'B-001');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('USUARIO_BLOQUEADO');
  });

  it('[US-4] CA8 (E2.R4, E2.Ejemplo "Doble") Con un préstamo en curso no se puede reservar otro vehículo', async () => {
    vehiculo(db, 'B-099', 'BICI', 'EN_USO');
    prestamoEnCurso(db, 'u1', 'B-099');

    const res = await reservar(app(db), 'B-002');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('PRESTAMO_ACTIVO');
  });

  it('[US-4] CA9 (E2.R5) Reservar un patinete con 19 % de batería se rechaza', async () => {
    const res = await reservar(app(db), 'P-018');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('BATERIA_INSUFICIENTE');
  });

  it('[US-4] CA10 (E2.R5) Reservar un patinete con 20 % de batería se acepta (valor límite)', async () => {
    const res = await reservar(app(db), 'P-017');

    expect(res.status).toBe(201);
    expect(estadoDe(db, 'P-017')).toBe('RESERVADO');
  });

  it('[US-4] CA11 (E2.R5) Una bici no se ve afectada por la regla de batería', async () => {
    const res = await reservar(app(db), 'B-001');

    expect(res.status).toBe(201);
    expect(estadoDe(db, 'B-001')).toBe('RESERVADO');
  });

  it('[US-4] CA12 (E2.R6, E2.Ejemplo "Reserva") Reserva de P-002 durante 10 minutos', async () => {
    const res = await reservar(app(db), 'P-002');

    expect(res.status).toBe(201);
    expect(estadoDe(db, 'P-002')).toBe('RESERVADO');
    expect(new Date(res.body.expiraEn).toISOString()).toBe('2026-12-01T08:20:00.000Z');
  });
});
