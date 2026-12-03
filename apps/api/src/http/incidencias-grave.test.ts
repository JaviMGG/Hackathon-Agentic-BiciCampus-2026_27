import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// [US-18] Reportar una incidencia grave sobre un vehículo reservado o en uso (E4 R5, R7; E2 R2).
// Reloj fijo: martes 1-dic-2026, Madrid = UTC+1. Se reutilizan los endpoints de US-4, US-6, US-7 y US-17.

let db: Database;
const dia = (hora: string) => `2026-12-01T${hora}+01:00`;

const appA = (ahora: string) => createApp({ db, ahora: () => new Date(ahora) });

const reportar = (ahora: string, vehiculoId: string, usuarioId: string, tipo: string, descripcion = 'Descripción válida') =>
  request(appA(ahora)).post(`/api/vehiculos/${vehiculoId}/incidencias`).send({ usuarioId, tipo, descripcion });

const devolver = (ahora: string, prestamoId: string, usuarioId: string) =>
  request(appA(ahora)).post(`/api/prestamos/${prestamoId}/devolver`).send({ usuarioId, estacionId: 'ST-05' });

/** B-006 EN_USO con un préstamo EN_CURSO de u1 iniciado a las 08:20. */
function b006EnUso() {
  db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = 'B-006'").run();
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
       inicio, fin, minutos, estado, excedido)
     VALUES ('pr06', 'BC-PR06', 'B-006', 'u1', 'ST-01', NULL, ?, NULL, NULL, 'EN_CURSO', 0)`,
  ).run(new Date(dia('08:20:00')).toISOString());
}

const vehiculo = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacion FROM vehiculo WHERE id = ?').get(id) as { estado: string; estacion: string | null };
const prestamo = () =>
  db.prepare("SELECT estado, importe_cent AS importe, recargo_cent AS recargo FROM prestamo WHERE id = 'pr06'").get() as {
    estado: string;
    importe: number | null;
    recargo: number | null;
  };

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  sembrarE2(db);
});

describe('[US-18] incidencia GRAVE sobre un vehículo reservado o en uso', () => {
  it('[US-18] CA1 una incidencia GRAVE deja el vehículo AVERIADO', async () => {
    const res = await reportar(dia('09:10:00'), 'B-003', 'u1', 'PINCHAZO', 'Rueda delantera pinchada');

    expect(res.status).toBe(201);
    expect(res.body.incidencia.gravedad).toBe('GRAVE');
    expect(vehiculo('B-003').estado).toBe('AVERIADO');
  });

  it('[US-18] CA2 una GRAVE sobre un vehículo RESERVADO anula la reserva', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'RESERVADO' WHERE id = 'B-002'").run();
    db.prepare(
      `INSERT INTO reserva (id, vehiculo_id, usuario_id, creada_en, expira_en, estado)
       VALUES ('r1', 'B-002', 'u1', ?, ?, 'ACTIVA')`,
    ).run(new Date(dia('09:05:00')).toISOString(), new Date(dia('09:15:00')).toISOString());

    const res = await reportar(dia('09:10:00'), 'B-002', 'u1', 'FRENOS');

    expect(res.status).toBe(201);
    expect((db.prepare("SELECT estado FROM reserva WHERE id = 'r1'").get() as { estado: string }).estado).toBe('ANULADA');
    expect(vehiculo('B-002').estado).toBe('AVERIADO');
  });

  it('[US-18] CA3 una GRAVE sobre un vehículo EN_USO no lo cambia hasta la devolución', async () => {
    b006EnUso();

    const res = await reportar(dia('09:10:00'), 'B-006', 'u1', 'FRENOS', 'Freno trasero sin respuesta');

    expect(res.status).toBe(201);
    expect(prestamo().estado).toBe('EN_CURSO');
    expect(vehiculo('B-006').estado).toBe('EN_USO');
  });

  it('[US-18] CA4 devolver tras una GRAVE del titular no cobra el viaje y deja el vehículo AVERIADO', async () => {
    b006EnUso();
    await reportar(dia('09:10:00'), 'B-006', 'u1', 'FRENOS', 'Freno trasero sin respuesta');

    const res = await devolver(dia('09:22:00'), 'pr06', 'u1');

    expect(res.status).toBe(200);
    expect(prestamo()).toMatchObject({ estado: 'FINALIZADO', importe: 0, recargo: 0 });
    expect(vehiculo('B-006')).toEqual({ estado: 'AVERIADO', estacion: 'ST-05' });
  });

  it('[US-18] CA5 una incidencia LEVE del titular no anula el cobro del viaje', async () => {
    b006EnUso();
    await reportar(dia('09:10:00'), 'B-006', 'u1', 'LUCES');

    const res = await devolver(dia('09:22:00'), 'pr06', 'u1');

    expect(res.status).toBe(200);
    expect(prestamo().importe).toBe(150);
    expect(vehiculo('B-006')).toEqual({ estado: 'DISPONIBLE', estacion: 'ST-05' });
  });

  it('[US-18] CA6 una GRAVE de un usuario que no es el titular no anula el cobro', async () => {
    b006EnUso();
    await reportar(dia('09:10:00'), 'B-006', 'u2', 'FRENOS');

    const res = await devolver(dia('09:22:00'), 'pr06', 'u1');

    expect(res.status).toBe(200);
    expect(prestamo().importe).toBe(150);
    expect(vehiculo('B-006')).toEqual({ estado: 'AVERIADO', estacion: 'ST-05' });
  });

  it('[US-18] CA7 reservar un vehículo AVERIADO se rechaza', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'AVERIADO' WHERE id = 'B-003'").run();

    // US-4 identifica al usuario con la cabecera X-Usuario-Id; se envía también en el cuerpo (convención de US-5 a US-7).
    const res = await request(appA(dia('09:10:00'))).post('/api/vehiculos/B-003/reservar').set('X-Usuario-Id', 'u2').send({ usuarioId: 'u2' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-18] CA8 desbloquear un vehículo AVERIADO se rechaza', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'AVERIADO' WHERE id = 'B-003'").run();

    const res = await request(appA(dia('09:10:00'))).post('/api/vehiculos/B-003/desbloquear').send({ usuarioId: 'u2' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
  });

  it('[US-18] CA9 devolver en zona libre tras una GRAVE del titular no cobra el viaje y deja el patinete AVERIADO en la zona', async () => {
    // P-002 EN_USO con un préstamo EN_CURSO de u1 iniciado a las 09:00 (sin incidencia: 50 + 15 × 22 + 100 de recargo libre).
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = 'P-002'").run();
    db.prepare(
      `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
         inicio, fin, minutos, estado, excedido)
       VALUES ('pr02', 'BC-PR02', 'P-002', 'u1', 'ST-01', NULL, ?, NULL, NULL, 'EN_CURSO', 0)`,
    ).run(new Date(dia('09:00:00')).toISOString());
    await reportar(dia('09:10:00'), 'P-002', 'u1', 'FRENOS', 'Freno delantero sin respuesta');

    const res = await request(appA(dia('09:22:00'))).post('/api/prestamos/pr02/devolver').send({ usuarioId: 'u1', zonaId: 'Z-01' });

    expect(res.status).toBe(200);
    expect(db.prepare("SELECT estado, importe_cent AS importe, recargo_cent AS recargo FROM prestamo WHERE id = 'pr02'").get()).toEqual({
      estado: 'FINALIZADO',
      importe: 0,
      recargo: 0,
    });
    expect(db.prepare("SELECT estado, estacion_id AS estacion, zona_id AS zona FROM vehiculo WHERE id = 'P-002'").get()).toEqual({
      estado: 'AVERIADO',
      estacion: null,
      zona: 'Z-01',
    });
  });
});
