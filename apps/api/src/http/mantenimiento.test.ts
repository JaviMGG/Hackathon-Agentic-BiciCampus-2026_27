import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// [US-8] Caducar reservas y marcar préstamos excedidos (E2 R6 y R12, ADR-008).
// Cada test parte de la semilla de E1 + usuarios u1–u3 sobre una base en memoria nueva.
// La hora se inyecta en createApp (ADR-007); Europe/Madrid en diciembre es UTC+1.

const dia = (hora: string) => `2026-12-01T${hora}+01:00`;

let db: Database;

function ejecutar(ahora: string) {
  const app = createApp({ db, ahora: () => new Date(ahora) });
  return request(app).post('/api/mantenimiento/ejecutar');
}

/** Reserva de `vehiculoId` por `usuarioId` creada a `creadaEn`; vence 10 minutos después. */
function reservar(
  vehiculoId: string,
  usuarioId: string,
  creadaEn: string,
  estado: 'ACTIVA' | 'CONSUMIDA' = 'ACTIVA',
) {
  const creada = new Date(creadaEn);
  const expira = new Date(creada.getTime() + 10 * 60 * 1000);
  db.prepare(
    `INSERT INTO reserva (id, vehiculo_id, usuario_id, creada_en, expira_en, estado)
     VALUES ('r1', ?, ?, ?, ?, ?)`,
  ).run(vehiculoId, usuarioId, creada.toISOString(), expira.toISOString(), estado);
  const estadoVehiculo = estado === 'ACTIVA' ? 'RESERVADO' : 'EN_USO';
  db.prepare('UPDATE vehiculo SET estado = ?, estacion_id = ? WHERE id = ?').run(
    estadoVehiculo,
    estado === 'ACTIVA' ? 'ST-01' : null,
    vehiculoId,
  );
}

/** Préstamo EN_CURSO de `usuarioId` con `vehiculoId`, que pasa a EN_USO y sale de su estación. */
function iniciarPrestamo(usuarioId: string, vehiculoId: string, inicio: string, id = 'pr01') {
  db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = ?").run(vehiculoId);
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
                           inicio, fin, minutos, estado, excedido)
     VALUES (?, ?, ?, ?, 'ST-01', NULL, ?, NULL, NULL, 'EN_CURSO', 0)`,
  ).run(id, `BC-${id.toUpperCase()}`, vehiculoId, usuarioId, new Date(inicio).toISOString());
}

const estadoVehiculo = (id: string) =>
  (db.prepare('SELECT estado FROM vehiculo WHERE id = ?').get(id) as { estado: string }).estado;
const estadoReserva = () =>
  (db.prepare("SELECT estado FROM reserva WHERE id = 'r1'").get() as { estado: string }).estado;
const prestamo = (id = 'pr01') =>
  db.prepare('SELECT estado, excedido FROM prestamo WHERE id = ?').get(id) as { estado: string; excedido: number };

beforeEach(() => {
  db = abrirBaseDeDatos();
  sembrarE1(db);
  sembrarE2(db);
});

describe('[US-8] POST /api/mantenimiento/ejecutar', () => {
  it('[US-8] CA1 el proceso libera una reserva caducada', async () => {
    reservar('P-002', 'u1', dia('09:10:00'));

    const res = await ejecutar(dia('09:21:00'));

    expect(res.status).toBe(200);
    expect(estadoVehiculo('P-002')).toBe('DISPONIBLE');
    expect(estadoReserva()).toBe('CADUCADA');
  });

  it('[US-8] CA2 una reserva de menos de 10 minutos no se caduca (valor límite)', async () => {
    reservar('P-002', 'u1', dia('09:10:00'));

    const res = await ejecutar(dia('09:19:00'));

    expect(res.status).toBe(200);
    expect(estadoVehiculo('P-002')).toBe('RESERVADO');
    expect(estadoReserva()).toBe('ACTIVA');
  });

  it('[US-8] CA3 el proceso marca como excedido un préstamo en curso de más de 4 h', async () => {
    iniciarPrestamo('u1', 'B-001', dia('09:10:00'));

    const res = await ejecutar(dia('13:20:00'));

    expect(res.status).toBe(200);
    expect(prestamo()).toEqual({ estado: 'EN_CURSO', excedido: 1 });
  });

  it('[US-8] CA4 el proceso no marca un préstamo en curso de exactamente 4 h (valor límite)', async () => {
    iniciarPrestamo('u1', 'B-001', dia('09:10:00'));

    const res = await ejecutar(dia('13:10:00'));

    expect(res.status).toBe(200);
    expect(prestamo()).toEqual({ estado: 'EN_CURSO', excedido: 0 });
  });

  it('[US-8] CA5 una reserva caduca exactamente a los 10 minutos (valor límite)', async () => {
    reservar('P-002', 'u1', dia('09:10:00'));

    const res = await ejecutar(dia('09:20:00'));

    expect(res.status).toBe(200);
    expect(estadoVehiculo('P-002')).toBe('DISPONIBLE');
    expect(estadoReserva()).toBe('CADUCADA');
  });

  it('[US-8] CA6 una reserva ya desbloqueada no se caduca', async () => {
    reservar('P-002', 'u1', dia('09:10:00'), 'CONSUMIDA');

    const res = await ejecutar(dia('09:21:00'));

    expect(res.status).toBe(200);
    expect(estadoVehiculo('P-002')).toBe('EN_USO');
    expect(estadoReserva()).toBe('CONSUMIDA');
  });

  it('[US-8] CA7 la ejecución informa de lo que ha hecho', async () => {
    reservar('P-002', 'u1', dia('09:10:00'));
    iniciarPrestamo('u2', 'B-001', dia('09:10:00'));

    const res = await ejecutar(dia('13:20:00'));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ reservasCaducadas: 1, prestamosExcedidos: 1 });
  });

  it('[US-8] CA8 ejecutar el proceso otra vez no repite el marcado', async () => {
    iniciarPrestamo('u1', 'B-001', dia('09:10:00'));
    await ejecutar(dia('13:20:00'));

    const res = await ejecutar(dia('13:25:00'));

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ reservasCaducadas: 0, prestamosExcedidos: 0 });
    expect(prestamo().excedido).toBe(1);
  });
});
