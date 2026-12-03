import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// [US-5] Desbloquear un vehículo reservado por mí (E2 R1–R6, mismo endpoint que US-6).
// Cada test parte de la semilla de E1 + usuarios u1–u3 sobre una base en memoria nueva.
// La hora se inyecta en createApp (ADR-007); Europe/Madrid en invierno es UTC+1.

const CODIGO = /^BC-[A-Z0-9]{4}$/;
const dia = (hora: string) => `2026-12-01T${hora}+01:00`;

let db: Database;

function desbloquear(ahora: string, vehiculoId: string, usuarioId: string) {
  const app = createApp({ db, ahora: () => new Date(ahora) });
  return request(app).post(`/api/vehiculos/${vehiculoId}/desbloquear`).send({ usuarioId });
}

/**
 * Reserva r1 de `vehiculoId` por `usuarioId` creada a `creadaEn`; vence 10 minutos después.
 * ACTIVA deja el vehículo RESERVADO; CADUCADA (la ha pasado el proceso de mantenimiento) lo deja DISPONIBLE.
 */
function reservar(vehiculoId: string, usuarioId: string, creadaEn: string, estado: 'ACTIVA' | 'CADUCADA' = 'ACTIVA') {
  const creada = new Date(creadaEn);
  const expira = new Date(creada.getTime() + 10 * 60 * 1000);
  db.prepare(
    `INSERT INTO reserva (id, vehiculo_id, usuario_id, creada_en, expira_en, estado)
     VALUES ('r1', ?, ?, ?, ?, ?)`,
  ).run(vehiculoId, usuarioId, creada.toISOString(), expira.toISOString(), estado);
  db.prepare('UPDATE vehiculo SET estado = ? WHERE id = ?').run(estado === 'ACTIVA' ? 'RESERVADO' : 'DISPONIBLE', vehiculoId);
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
  ).run(
    id,
    `BC-${id.toUpperCase().padEnd(4, '0').slice(0, 4)}`,
    vehiculoId,
    usuarioId,
    new Date(opciones.inicio).toISOString(),
    opciones.fin ? new Date(opciones.fin).toISOString() : null,
    estado,
    opciones.excedido,
  );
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
const estadoReserva = () =>
  (db.prepare("SELECT estado FROM reserva WHERE id = 'r1'").get() as { estado: string }).estado;

beforeEach(() => {
  db = abrirBaseDeDatos();
  sembrarE1(db);
  sembrarE2(db);
});

describe('[US-5] POST /api/vehiculos/:id/desbloquear con reserva', () => {
  it('[US-5] CA1 desbloquear mi reserva vigente inicia el préstamo', async () => {
    reservar('P-002', 'u1', dia('09:10:00'));

    const res = await desbloquear(dia('09:15:00'), 'P-002', 'u1');

    expect(res.status).toBe(201);
    expect(res.body.prestamo.codigo).toMatch(CODIGO);
    expect(estadoVehiculo('P-002')).toBe('EN_USO');
    expect(estadoReserva()).toBe('CONSUMIDA');
    const fila = db
      .prepare("SELECT estado, estacion_origen_id AS origen, usuario_id AS usuario FROM prestamo WHERE vehiculo_id = 'P-002'")
      .get() as { estado: string; origen: string; usuario: string };
    expect(fila).toEqual({ estado: 'EN_CURSO', origen: 'ST-01', usuario: 'u1' });
  });

  it('[US-5] CA2 desbloquear a los 9 minutos de la reserva se acepta', async () => {
    reservar('P-002', 'u1', dia('09:10:00'));

    const res = await desbloquear(dia('09:19:00'), 'P-002', 'u1');

    expect(res.status).toBe(201);
    expect(res.body.prestamo.codigo).toMatch(CODIGO);
  });

  it('[US-5] CA3 desbloquear una reserva caducada por el proceso devuelve RESERVA_CADUCADA', async () => {
    reservar('P-002', 'u1', dia('09:10:00'), 'CADUCADA');

    const res = await desbloquear(dia('09:22:00'), 'P-002', 'u1');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('RESERVA_CADUCADA');
    expect(estadoVehiculo('P-002')).toBe('DISPONIBLE');
  });

  it('[US-5] CA4 desbloquear fuera de servicio se rechaza aunque la reserva siga vigente', async () => {
    reservar('P-002', 'u1', dia('21:52:00'));

    const res = await desbloquear(dia('22:01:00'), 'P-002', 'u1');

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FUERA_DE_SERVICIO');
  });

  it('[US-5] CA5 desbloquear una reserva de otro usuario se rechaza (VEHICULO_NO_DISPONIBLE)', async () => {
    reservar('P-003', 'u1', dia('09:10:00'));

    const res = await desbloquear(dia('09:15:00'), 'P-003', 'u2');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(estadoVehiculo('P-003')).toBe('RESERVADO');
  });

  it('[US-5] CA6 un usuario bloqueado no puede desbloquear (USUARIO_BLOQUEADO)', async () => {
    excesosDeU3();
    reservar('B-001', 'u3', '2026-11-25T09:10:00+01:00');

    const res = await desbloquear('2026-11-25T09:15:00+01:00', 'B-001', 'u3');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('USUARIO_BLOQUEADO');
  });

  it('[US-5] CA7 con un préstamo en curso no se puede desbloquear otro vehículo (PRESTAMO_ACTIVO)', async () => {
    insertarPrestamo('p1', 'u1', 'B-001', 'EN_CURSO', { inicio: dia('08:50:00'), fin: null, excedido: 0 });
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = 'B-001'").run();
    reservar('P-002', 'u1', dia('09:10:00'));

    const res = await desbloquear(dia('09:15:00'), 'P-002', 'u1');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('PRESTAMO_ACTIVO');
  });

  it('[US-5] CA8 un patinete reservado con 19 % de batería no se desbloquea (BATERIA_INSUFICIENTE)', async () => {
    reservar('P-018', 'u1', dia('09:10:00'));

    const res = await desbloquear(dia('09:15:00'), 'P-018', 'u1');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('BATERIA_INSUFICIENTE');
  });

  it('[US-5] CA9 una reserva vencida se rechaza aunque el proceso de mantenimiento no haya corrido', async () => {
    reservar('P-002', 'u1', dia('09:10:00'));

    const res = await desbloquear(dia('09:22:00'), 'P-002', 'u1');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('RESERVA_CADUCADA');
    expect(estadoVehiculo('P-002')).toBe('RESERVADO');
    expect(estadoReserva()).toBe('ACTIVA');
  });

  it('[US-5] CA10 a los 10 minutos justos la reserva ya está caducada (valor límite)', async () => {
    reservar('P-002', 'u1', dia('09:10:00'));

    const res = await desbloquear(dia('09:20:00'), 'P-002', 'u1');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('RESERVA_CADUCADA');
  });

  it('[US-5] CA11 si fallan R5 y R6 se devuelve la primera de la tabla (BATERIA_INSUFICIENTE)', async () => {
    reservar('P-018', 'u1', dia('09:10:00'));

    const res = await desbloquear(dia('09:25:00'), 'P-018', 'u1');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('BATERIA_INSUFICIENTE');
  });

  it('[US-5] CA12 la caducidad solo afecta al titular de la reserva', async () => {
    reservar('P-002', 'u1', dia('09:10:00'), 'CADUCADA');

    const res = await desbloquear(dia('09:22:00'), 'P-002', 'u2');

    expect(res.status).toBe(201);
    expect(res.body.prestamo.codigo).toMatch(CODIGO);
    expect(estadoVehiculo('P-002')).toBe('EN_USO');
  });
});
