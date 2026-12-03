import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// [US-6] Desbloquear un vehículo disponible sin reserva (E2 R1–R5, CR1 C4, ADR-009).
// Cada test parte de la semilla de E1 + usuarios u1–u3 sobre una base en memoria nueva.
// La hora se inyecta en createApp (ADR-007); Europe/Madrid en diciembre es UTC+1.

const CODIGO = /^BC-[A-Z0-9]{4}$/;

let db: Database;

const reloj = (iso: string) => () => new Date(iso);
const MARTES_0910 = '2026-12-01T09:10:00+01:00';

function desbloquear(ahora: string, vehiculoId: string, cuerpo: unknown) {
  const app = createApp({ db, ahora: reloj(ahora) });
  return request(app).post(`/api/vehiculos/${vehiculoId}/desbloquear`).send(cuerpo as object);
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

/** u3 supera las 4 h el 2-nov y el 20-nov (E3.Ejemplo "Bloqueo"): bloqueada hasta el 27-nov. */
function excesosDeU3() {
  insertarPrestamo('x1', 'u3', 'B-010', 'FINALIZADO', {
    inicio: '2026-11-02T08:00:00+01:00', fin: '2026-11-02T13:00:00+01:00', excedido: 1,
  });
  insertarPrestamo('x2', 'u3', 'B-010', 'FINALIZADO', {
    inicio: '2026-11-20T08:30:00+01:00', fin: '2026-11-20T13:30:00+01:00', excedido: 1,
  });
}

const estadoVehiculo = (id: string) =>
  (db.prepare('SELECT estado FROM vehiculo WHERE id = ?').get(id) as { estado: string }).estado;

beforeEach(() => {
  db = abrirBaseDeDatos();
  sembrarE1(db);
  sembrarE2(db);
});

describe('[US-6] POST /api/vehiculos/:id/desbloquear', () => {
  it('[US-6] CA1 desbloquear B-001 disponible inicia el préstamo', async () => {
    const res = await desbloquear(MARTES_0910, 'B-001', { usuarioId: 'u1' });

    expect(res.status).toBe(201);
    expect(res.body.prestamo.codigo).toMatch(CODIGO);
    expect(estadoVehiculo('B-001')).toBe('EN_USO');
    const fila = db
      .prepare("SELECT estado, estacion_origen_id AS origen, usuario_id AS usuario FROM prestamo WHERE vehiculo_id = 'B-001'")
      .get() as { estado: string; origen: string; usuario: string };
    expect(fila).toEqual({ estado: 'EN_CURSO', origen: 'ST-01', usuario: 'u1' });
  });

  it('[US-6] CA2 desbloquear a las 06:59 se rechaza con FUERA_DE_SERVICIO', async () => {
    const res = await desbloquear('2026-12-01T06:59:00+01:00', 'B-001', { usuarioId: 'u1' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FUERA_DE_SERVICIO');
    expect(estadoVehiculo('B-001')).toBe('DISPONIBLE');
  });

  it('[US-6] CA3 desbloquear a las 22:05 se rechaza con FUERA_DE_SERVICIO', async () => {
    const res = await desbloquear('2026-12-01T22:05:00+01:00', 'B-003', { usuarioId: 'u1' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FUERA_DE_SERVICIO');
  });

  it('[US-6] CA4 desbloquear un vehículo averiado se rechaza con VEHICULO_NO_DISPONIBLE', async () => {
    const res = await desbloquear(MARTES_0910, 'B-060', { usuarioId: 'u2' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-6] CA5 un usuario bloqueado no puede desbloquear (USUARIO_BLOQUEADO)', async () => {
    excesosDeU3();

    const res = await desbloquear('2026-11-25T09:10:00+01:00', 'B-001', { usuarioId: 'u3' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('USUARIO_BLOQUEADO');
    expect(estadoVehiculo('B-001')).toBe('DISPONIBLE');
  });

  it('[US-6] CA6 con B-001 en curso no se puede desbloquear B-002 (PRESTAMO_ACTIVO)', async () => {
    insertarPrestamo('p1', 'u1', 'B-001', 'EN_CURSO', { inicio: '2026-12-01T08:50:00+01:00', fin: null, excedido: 0 });
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = 'B-001'").run();

    const res = await desbloquear(MARTES_0910, 'B-002', { usuarioId: 'u1' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('PRESTAMO_ACTIVO');
    expect(estadoVehiculo('B-002')).toBe('DISPONIBLE');
  });

  it('[US-6] CA7 desbloquear P-018 con 19 % se rechaza con BATERIA_INSUFICIENTE', async () => {
    const res = await desbloquear(MARTES_0910, 'P-018', { usuarioId: 'u1' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('BATERIA_INSUFICIENTE');
  });

  it('[US-6] CA8 desbloquear P-017 con 20 % se acepta (valor límite)', async () => {
    const res = await desbloquear(MARTES_0910, 'P-017', { usuarioId: 'u1' });

    expect(res.status).toBe(201);
    expect(res.body.prestamo.codigo).toMatch(CODIGO);
    expect(estadoVehiculo('P-017')).toBe('EN_USO');
  });

  it('[US-6] CA9 una bici sin batería no se ve afectada por la regla de batería', async () => {
    const bateria = db.prepare("SELECT bateria FROM vehiculo WHERE id = 'B-001'").get() as { bateria: number | null };
    expect(bateria.bateria).toBeNull();

    const res = await desbloquear(MARTES_0910, 'B-001', { usuarioId: 'u1' });

    expect(res.status).toBe(201);
  });

  it('[US-6] CA10 si fallan R2 y R3 se devuelve la primera de la tabla (VEHICULO_NO_DISPONIBLE)', async () => {
    excesosDeU3();

    const res = await desbloquear('2026-11-25T09:10:00+01:00', 'B-060', { usuarioId: 'u3' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-6] CA11 desbloquear un patinete FUERA_DE_ESTACION se rechaza (VEHICULO_NO_DISPONIBLE)', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01' WHERE id = 'P-002'").run();

    const res = await desbloquear(MARTES_0910, 'P-002', { usuarioId: 'u1' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-6] CA12 desbloquear a las 07:00 se acepta (valor límite)', async () => {
    const res = await desbloquear('2026-12-01T07:00:00+01:00', 'B-001', { usuarioId: 'u1' });

    expect(res.status).toBe(201);
    expect(res.body.prestamo.codigo).toMatch(CODIGO);
  });

  it('[US-6] CA13 con una reserva en curso no se puede desbloquear otro vehículo (PRESTAMO_ACTIVO)', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'RESERVADO' WHERE id = 'P-002'").run();
    db.prepare(
      `INSERT INTO reserva (id, vehiculo_id, usuario_id, creada_en, expira_en, estado)
       VALUES ('r1', 'P-002', 'u1', ?, ?, 'ACTIVA')`,
    ).run(new Date('2026-12-01T09:10:00+01:00').toISOString(), new Date('2026-12-01T09:20:00+01:00').toISOString());

    const res = await desbloquear('2026-12-01T09:15:00+01:00', 'B-002', { usuarioId: 'u1' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('PRESTAMO_ACTIVO');
  });

  it('[US-6] CA14 desbloquear un vehículo que no existe devuelve 404 NO_ENCONTRADO', async () => {
    const res = await desbloquear(MARTES_0910, 'B-999', { usuarioId: 'u1' });

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NO_ENCONTRADO');
  });

  it('[US-6] CA15 una petición sin usuario válido se rechaza con PETICION_INVALIDA', async () => {
    const sinUsuario = await desbloquear(MARTES_0910, 'B-001', {});
    const inexistente = await desbloquear(MARTES_0910, 'B-001', { usuarioId: 'u99' });

    for (const res of [sinUsuario, inexistente]) {
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('PETICION_INVALIDA');
    }
    expect(estadoVehiculo('B-001')).toBe('DISPONIBLE');
  });
});
