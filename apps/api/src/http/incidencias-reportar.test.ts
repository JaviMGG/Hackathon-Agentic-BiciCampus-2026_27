import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// [US-17] Reportar una incidencia sobre un vehículo (E4 R1–R4, R6; ADR-004).
// Reloj fijo: martes 1-dic-2026, 09:10 Madrid (CET = UTC+1). u1 y u2 son USUARIO (E0).

let db: Database;
const MARTES_0910 = '2026-12-01T09:10:00+01:00';

function reportar(vehiculoId: string, cuerpo: Record<string, unknown>, ahora = MARTES_0910) {
  return request(createApp({ db, ahora: () => new Date(ahora) })).post(`/api/vehiculos/${vehiculoId}/incidencias`).send(cuerpo);
}

type FilaIncidencia = { vehiculo_id: string; usuario_id: string; tipo: string; estado: string };
const incidencias = () => db.prepare('SELECT vehiculo_id, usuario_id, tipo, estado FROM incidencia').all() as FilaIncidencia[];
const estadoVehiculo = (id: string) => (db.prepare('SELECT estado FROM vehiculo WHERE id = ?').get(id) as { estado: string }).estado;

let seq = 0;
function sembrarIncidencia(o: { vehiculoId: string; usuarioId: string; tipo: string; estado?: string; creadaEn?: string }) {
  seq += 1;
  const grave = ['FRENOS', 'PINCHAZO'].includes(o.tipo);
  db.prepare(
    `INSERT INTO incidencia (id, vehiculo_id, usuario_id, tipo, gravedad, descripcion, estado, creada_en, resuelta_en)
     VALUES (?, ?, ?, ?, ?, 'Descripción de prueba', ?, ?, NULL)`,
  ).run(`I-${seq}`, o.vehiculoId, o.usuarioId, o.tipo, grave ? 'GRAVE' : 'LEVE', o.estado ?? 'ABIERTA', new Date(o.creadaEn ?? MARTES_0910).toISOString());
}

/** n incidencias OTRO de u1 sobre B-010, B-011… en las horas dadas (por defecto hoy a las 08:00 Madrid). */
function incidenciasDeU1(n: number, creadaEn = '2026-12-01T08:00:00+01:00') {
  for (let i = 0; i < n; i++) sembrarIncidencia({ vehiculoId: `B-0${10 + i}`, usuarioId: 'u1', tipo: 'OTRO', creadaEn });
}

const valida = 'Descripción válida de la incidencia';

beforeEach(() => {
  seq = 0;
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  sembrarE2(db);
});

describe('[US-17] POST /api/vehiculos/:id/incidencias', () => {
  it('[US-17] CA1 descripción de 3 caracteres se rechaza', async () => {
    const res = await reportar('B-005', { usuarioId: 'u1', tipo: 'OTRO', descripcion: 'mal' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('DESCRIPCION_INVALIDA');
    expect(incidencias()).toHaveLength(0);
  });

  it('[US-17] CA2 descripción de 4 caracteres se rechaza', async () => {
    const res = await reportar('B-005', { usuarioId: 'u1', tipo: 'OTRO', descripcion: 'roto' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('DESCRIPCION_INVALIDA');
  });

  it('[US-17] CA3 descripción de 5 caracteres se acepta', async () => {
    const res = await reportar('B-005', { usuarioId: 'u1', tipo: 'OTRO', descripcion: 'ruido' });

    expect(res.status).toBe(201);
    expect(res.body.incidencia).toMatchObject({ estado: 'ABIERTA', gravedad: 'LEVE', vehiculoId: 'B-005', usuarioId: 'u1' });
    expect(new Date(res.body.incidencia.creadaEn).getTime()).toBe(new Date(MARTES_0910).getTime());
  });

  it('[US-17] CA4 descripción de 200 caracteres se acepta', async () => {
    const res = await reportar('B-005', { usuarioId: 'u1', tipo: 'OTRO', descripcion: 'a'.repeat(200) });

    expect(res.status).toBe(201);
  });

  it('[US-17] CA5 descripción de 201 caracteres se rechaza', async () => {
    const res = await reportar('B-005', { usuarioId: 'u1', tipo: 'OTRO', descripcion: 'a'.repeat(201) });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('DESCRIPCION_INVALIDA');
  });

  it('[US-17] CA6 BATERIA sobre una bici se rechaza', async () => {
    const res = await reportar('B-005', { usuarioId: 'u1', tipo: 'BATERIA', descripcion: valida });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('TIPO_NO_APLICABLE');
  });

  it('[US-17] CA7 BATERIA sobre un patinete se acepta como LEVE', async () => {
    const res = await reportar('P-017', { usuarioId: 'u1', tipo: 'BATERIA', descripcion: valida });

    expect(res.status).toBe(201);
    expect(res.body.incidencia.gravedad).toBe('LEVE');
  });

  it('[US-17] CA8 el mismo tipo sobre el mismo vehículo con una incidencia suya sin resolver se rechaza', async () => {
    sembrarIncidencia({ vehiculoId: 'B-004', usuarioId: 'u1', tipo: 'LUCES' });

    const res = await reportar('B-004', { usuarioId: 'u1', tipo: 'LUCES', descripcion: valida });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('INCIDENCIA_DUPLICADA');
    expect(incidencias()).toHaveLength(1);
  });

  it('[US-17] CA9 el mismo tipo cuando la anterior ya está RESUELTA se acepta', async () => {
    sembrarIncidencia({ vehiculoId: 'B-004', usuarioId: 'u1', tipo: 'LUCES', estado: 'RESUELTA' });

    const res = await reportar('B-004', { usuarioId: 'u1', tipo: 'LUCES', descripcion: valida });

    expect(res.status).toBe(201);
  });

  it('[US-17] CA10 otro tipo sobre el mismo vehículo no es duplicada', async () => {
    sembrarIncidencia({ vehiculoId: 'B-004', usuarioId: 'u1', tipo: 'LUCES' });

    const res = await reportar('B-004', { usuarioId: 'u1', tipo: 'OTRO', descripcion: valida });

    expect(res.status).toBe(201);
  });

  it('[US-17] CA11 el mismo tipo reportado por otro usuario no es duplicada', async () => {
    sembrarIncidencia({ vehiculoId: 'B-004', usuarioId: 'u1', tipo: 'LUCES' });

    const res = await reportar('B-004', { usuarioId: 'u2', tipo: 'LUCES', descripcion: valida });

    expect(res.status).toBe(201);
  });

  it('[US-17] CA12 la quinta incidencia del día de u1 se acepta', async () => {
    incidenciasDeU1(4);

    const res = await reportar('B-014', { usuarioId: 'u1', tipo: 'OTRO', descripcion: valida });

    expect(res.status).toBe(201);
  });

  it('[US-17] CA13 la sexta incidencia del día de u1 se rechaza', async () => {
    incidenciasDeU1(5);

    const res = await reportar('B-015', { usuarioId: 'u1', tipo: 'OTRO', descripcion: valida });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('LIMITE_INCIDENCIAS');
    expect(incidencias()).toHaveLength(5);
  });

  it('[US-17] CA14 el límite diario se reinicia al cambiar de día', async () => {
    incidenciasDeU1(5, '2026-12-01T23:30:00+01:00');

    const res = await reportar('B-015', { usuarioId: 'u1', tipo: 'OTRO', descripcion: valida }, '2026-12-02T00:05:00+01:00');

    expect(res.status).toBe(201);
  });

  it('[US-17] CA15 una incidencia LEVE no cambia el estado del vehículo', async () => {
    const res = await reportar('B-004', { usuarioId: 'u1', tipo: 'LUCES', descripcion: 'Luz trasera no enciende' });

    expect(res.status).toBe(201);
    expect(estadoVehiculo('B-004')).toBe('DISPONIBLE');
  });

  it('[US-17] CA16 si fallan varias reglas, se devuelve la primera de la tabla', async () => {
    const res = await reportar('B-005', { usuarioId: 'u1', tipo: 'BATERIA', descripcion: 'mal' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('DESCRIPCION_INVALIDA');
    expect(incidencias()).toHaveLength(0);
  });
});
