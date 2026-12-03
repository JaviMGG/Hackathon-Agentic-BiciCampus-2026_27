import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// [US-4] Reservar un vehículo (E2 R1–R6, CR1 C4, ADR-009). Criterios del issue #18 (refinados, ADR-010).
// Cada test parte de la semilla de E1 + usuarios u1–u5 sobre una base en memoria nueva.
// La hora se inyecta en createApp (ADR-007); Europe/Madrid en noviembre y diciembre es UTC+1.
// Sin autenticación real (E0): «u1 reserva B-001» = POST /api/vehiculos/B-001/reservar con { usuarioId: 'u1' }.

let db: Database;

const reloj = (iso: string) => () => new Date(iso);
const MARTES_0910 = '2026-12-01T09:10:00+01:00';
const MIERCOLES_25_NOV_0910 = '2026-11-25T09:10:00+01:00';

function reservar(ahora: string, vehiculoId: string, cuerpo: unknown) {
  const app = createApp({ db, ahora: reloj(ahora) });
  return request(app).post(`/api/vehiculos/${vehiculoId}/reservar`).send(cuerpo as object);
}

function insertarPrestamo(
  id: string,
  usuarioId: string,
  vehiculoId: string,
  estado: 'EN_CURSO' | 'FINALIZADO',
  opciones: { inicio: string; fin: string | null; excedido: 0 | 1 },
) {
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
                           inicio, fin, minutos, estado, excedido)
     VALUES (?, ?, ?, ?, 'ST-01', NULL, ?, ?, NULL, ?, ?)`,
  ).run(id, `BC-${id.toUpperCase().padEnd(4, '0').slice(0, 4)}`, vehiculoId, usuarioId, new Date(opciones.inicio).toISOString(),
    opciones.fin ? new Date(opciones.fin).toISOString() : null, estado, opciones.excedido);
}

/**
 * E3, ejemplo «Bloqueo»: u3 tiene préstamos excedidos el 2-nov y el 20-nov a las 10:00 (préstamos nocturnos
 * de más de 4 h, desbloqueados la víspera a las 21:30). Queda bloqueada 7 días desde el segundo exceso,
 * hasta el 27-nov a las 10:00 (E3 R5).
 */
function excesosDeU3() {
  insertarPrestamo('x1', 'u3', 'B-010', 'FINALIZADO', {
    inicio: '2026-11-01T21:30:00+01:00', fin: '2026-11-02T10:00:00+01:00', excedido: 1,
  });
  insertarPrestamo('x2', 'u3', 'B-010', 'FINALIZADO', {
    inicio: '2026-11-19T21:30:00+01:00', fin: '2026-11-20T10:00:00+01:00', excedido: 1,
  });
}

/** Reserva ACTIVA de `usuarioId` sobre `vehiculoId`, creada el 1-dic a las 09:05 y que caduca a las 09:15 (E2 R6). */
function reservaActiva(id: string, usuarioId: string, vehiculoId: string) {
  db.prepare("UPDATE vehiculo SET estado = 'RESERVADO' WHERE id = ?").run(vehiculoId);
  db.prepare(
    `INSERT INTO reserva (id, vehiculo_id, usuario_id, creada_en, expira_en, estado)
     VALUES (?, ?, ?, ?, ?, 'ACTIVA')`,
  ).run(id, vehiculoId, usuarioId, new Date('2026-12-01T09:05:00+01:00').toISOString(),
    new Date('2026-12-01T09:15:00+01:00').toISOString());
}

const estadoVehiculo = (id: string) =>
  (db.prepare('SELECT estado FROM vehiculo WHERE id = ?').get(id) as { estado: string }).estado;

const reservasDe = (vehiculoId: string) =>
  db.prepare('SELECT id, usuario_id AS usuario, estado FROM reserva WHERE vehiculo_id = ?').all(vehiculoId) as Array<{
    id: string;
    usuario: string;
    estado: string;
  }>;

beforeEach(() => {
  db = abrirBaseDeDatos();
  sembrarE1(db);
  sembrarE2(db);
});

describe('[US-4] POST /api/vehiculos/:id/reservar', () => {
  it('[US-4] CA1 (E2.R1) Reservar a las 06:59 se rechaza', async () => {
    const res = await reservar('2026-12-01T06:59:00+01:00', 'B-001', { usuarioId: 'u1' });

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ code: 'FUERA_DE_SERVICIO', message: expect.any(String) });
    expect(estadoVehiculo('B-001')).toBe('DISPONIBLE');
  });

  it('[US-4] CA2 (E2.R1) Reservar a las 07:00 se acepta (valor límite)', async () => {
    const res = await reservar('2026-12-01T07:00:00+01:00', 'B-001', { usuarioId: 'u1' });

    expect(res.status).toBe(201);
    expect(estadoVehiculo('B-001')).toBe('RESERVADO');
  });

  it('[US-4] CA3 (E2.R1) Reservar a las 22:01 se rechaza', async () => {
    const res = await reservar('2026-12-01T22:01:00+01:00', 'B-001', { usuarioId: 'u1' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FUERA_DE_SERVICIO');
    expect(estadoVehiculo('B-001')).toBe('DISPONIBLE');
  });

  it('[US-4] CA4 (E2.R2) Reservar un vehículo averiado se rechaza', async () => {
    const res = await reservar(MARTES_0910, 'B-060', { usuarioId: 'u1' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(estadoVehiculo('B-060')).toBe('AVERIADO');
  });

  it('[US-4] CA5 (E2.R2) Reservar un vehículo ya reservado por otro usuario se rechaza', async () => {
    reservaActiva('r-u2', 'u2', 'P-003');

    const res = await reservar(MARTES_0910, 'P-003', { usuarioId: 'u1' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(estadoVehiculo('P-003')).toBe('RESERVADO');
    expect(reservasDe('P-003')).toEqual([{ id: 'r-u2', usuario: 'u2', estado: 'ACTIVA' }]);
  });

  it('[US-4] CA6 (E2.R2, E2.R3) Si fallan R2 y R3, se devuelve la primera de la tabla', async () => {
    excesosDeU3();

    const res = await reservar(MIERCOLES_25_NOV_0910, 'B-060', { usuarioId: 'u3' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-4] CA7 (E2.R3) Un usuario bloqueado no puede reservar', async () => {
    excesosDeU3();

    const res = await reservar(MIERCOLES_25_NOV_0910, 'B-001', { usuarioId: 'u3' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('USUARIO_BLOQUEADO');
    expect(estadoVehiculo('B-001')).toBe('DISPONIBLE');
  });

  it('[US-4] CA8 (E2.R4, E2.Ejemplo "Doble") Con un préstamo en curso no se puede reservar otro vehículo', async () => {
    insertarPrestamo('p1', 'u1', 'B-001', 'EN_CURSO', { inicio: '2026-12-01T08:50:00+01:00', fin: null, excedido: 0 });
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = 'B-001'").run();

    const res = await reservar(MARTES_0910, 'B-002', { usuarioId: 'u1' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('PRESTAMO_ACTIVO');
    expect(estadoVehiculo('B-002')).toBe('DISPONIBLE');
  });

  it('[US-4] CA9 (E2.R5) Reservar un patinete con 19 % de batería se rechaza', async () => {
    const res = await reservar(MARTES_0910, 'P-018', { usuarioId: 'u1' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('BATERIA_INSUFICIENTE');
    expect(estadoVehiculo('P-018')).toBe('DISPONIBLE');
  });

  it('[US-4] CA10 (E2.R5) Reservar un patinete con 20 % de batería se acepta (valor límite)', async () => {
    const res = await reservar(MARTES_0910, 'P-017', { usuarioId: 'u1' });

    expect(res.status).toBe(201);
    expect(estadoVehiculo('P-017')).toBe('RESERVADO');
  });

  it('[US-4] CA11 (E2.R5) Una bici no se ve afectada por la regla de batería', async () => {
    const bateria = db.prepare("SELECT bateria FROM vehiculo WHERE id = 'B-001'").get() as { bateria: number | null };
    expect(bateria.bateria).toBeNull();

    const res = await reservar(MARTES_0910, 'B-001', { usuarioId: 'u1' });

    expect(res.status).toBe(201);
    expect(estadoVehiculo('B-001')).toBe('RESERVADO');
  });

  it('[US-4] CA12 (E2.R6, E2.Ejemplo "Reserva") Reserva de P-002 durante 10 minutos', async () => {
    const res = await reservar(MARTES_0910, 'P-002', { usuarioId: 'u1' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(String),
      vehiculoId: 'P-002',
      usuarioId: 'u1',
      creadaEn: expect.any(String),
      expiraEn: expect.any(String),
      estado: 'ACTIVA',
    });
    expect(new Date(res.body.creadaEn).toISOString()).toBe('2026-12-01T08:10:00.000Z');
    expect(new Date(res.body.expiraEn).toISOString()).toBe('2026-12-01T08:20:00.000Z');
    expect(estadoVehiculo('P-002')).toBe('RESERVADO');
    const fila = db
      .prepare('SELECT vehiculo_id AS vehiculo, usuario_id AS usuario, expira_en AS expiraEn, estado FROM reserva WHERE id = ?')
      .get(res.body.id) as { vehiculo: string; usuario: string; expiraEn: string; estado: string };
    expect(fila).toEqual({ vehiculo: 'P-002', usuario: 'u1', expiraEn: expect.any(String), estado: 'ACTIVA' });
    expect(new Date(fila.expiraEn).toISOString()).toBe('2026-12-01T08:20:00.000Z');
  });

  it('[US-4] CA13 (CR1.C4, E2.R2) Reservar un patinete FUERA_DE_ESTACION se rechaza', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01' WHERE id = 'P-002'").run();

    const res = await reservar(MARTES_0910, 'P-002', { usuarioId: 'u1' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(estadoVehiculo('P-002')).toBe('FUERA_DE_ESTACION');
    expect(reservasDe('P-002')).toEqual([]);
  });

  it('[US-4] CA14 (E2.R1) Reservar a las 22:00 se acepta (valor límite)', async () => {
    const res = await reservar('2026-12-01T22:00:00+01:00', 'B-001', { usuarioId: 'u1' });

    expect(res.status).toBe(201);
    expect(estadoVehiculo('B-001')).toBe('RESERVADO');
  });

  it('[US-4] CA15 (E2.R1, E2.R2) Si fallan R1 y R2, se devuelve la primera de la tabla', async () => {
    const res = await reservar('2026-12-01T06:59:00+01:00', 'B-060', { usuarioId: 'u1' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FUERA_DE_SERVICIO');
  });

  it('[US-4] CA16 (E2.R2) Reservar un vehículo que ya tienes reservado se rechaza', async () => {
    reservaActiva('r1', 'u1', 'P-002');

    const res = await reservar(MARTES_0910, 'P-002', { usuarioId: 'u1' });

    // En reservar, «el mismo usuario» de R2 no cuenta (solo vale para desbloquear) y R2 va antes que R4.
    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(estadoVehiculo('P-002')).toBe('RESERVADO');
    expect(reservasDe('P-002')).toEqual([{ id: 'r1', usuario: 'u1', estado: 'ACTIVA' }]);
  });

  it('[US-4] CA17 (E2.R4) Con una reserva activa no se puede reservar otro vehículo', async () => {
    reservaActiva('r1', 'u1', 'P-002');

    const res = await reservar(MARTES_0910, 'B-002', { usuarioId: 'u1' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('PRESTAMO_ACTIVO');
    expect(estadoVehiculo('B-002')).toBe('DISPONIBLE');
    expect(reservasDe('B-002')).toEqual([]);
  });

  it('[US-4] CA18 (ADR-009) Reservar un vehículo que no existe', async () => {
    const res = await reservar(MARTES_0910, 'B-999', { usuarioId: 'u1' });

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ code: 'NO_ENCONTRADO', message: expect.any(String) });
  });

  it('[US-4] CA19 (ADR-009) Petición sin usuario o con usuario inexistente', async () => {
    const sinUsuario = await reservar(MARTES_0910, 'B-001', {});
    const inexistente = await reservar(MARTES_0910, 'B-001', { usuarioId: 'u99' });

    for (const res of [sinUsuario, inexistente]) {
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('PETICION_INVALIDA');
    }
    expect(estadoVehiculo('B-001')).toBe('DISPONIBLE');
    expect(reservasDe('B-001')).toEqual([]);
  });
});
