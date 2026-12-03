import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2, sembrarE4 } from '../infra/db.js';

// [US-21] Resolver una incidencia y devolver el vehículo a servicio (E4 R9, R11).
// Reloj fijo: martes 1-dic-2026, 09:10 Madrid (UTC+1). u4 OPERARIO. Semilla de E4: incidencia GRAVE de FRENOS de B-060.

let db: Database;
const MARTES_0910 = new Date('2026-12-01T09:10:00+01:00');

const resolver = (incidenciaId: string) =>
  request(createApp({ db, ahora: () => MARTES_0910 })).patch(`/api/incidencias/${incidenciaId}`).send({ usuarioId: 'u4', estado: 'RESUELTA' });

const idDe = (vehiculoId: string, tipo: string) =>
  (db.prepare('SELECT id FROM incidencia WHERE vehiculo_id = ? AND tipo = ?').get(vehiculoId, tipo) as { id: string }).id;
const incidencia = (id: string) =>
  db.prepare('SELECT estado, resuelta_en AS resueltaEn FROM incidencia WHERE id = ?').get(id) as { estado: string; resueltaEn: string | null };
const vehiculo = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacion, bateria FROM vehiculo WHERE id = ?').get(id) as {
    estado: string;
    estacion: string | null;
    bateria: number | null;
  };

let seq = 0;
function sembrarIncidencia(vehiculoId: string, tipo: string, estado: string, usuarioId = 'u1') {
  seq += 1;
  const grave = ['FRENOS', 'PINCHAZO'].includes(tipo);
  db.prepare(
    `INSERT INTO incidencia (id, vehiculo_id, usuario_id, tipo, gravedad, descripcion, estado, creada_en, resuelta_en)
     VALUES (?, ?, ?, ?, ?, 'Descripción de prueba', ?, '2026-11-30T10:00:00.000Z', NULL)`,
  ).run(`X-${seq}`, vehiculoId, usuarioId, tipo, grave ? 'GRAVE' : 'LEVE', estado);
}

beforeEach(() => {
  seq = 0;
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  sembrarE2(db);
  sembrarE4(db);
});

describe('[US-21] resolver una incidencia (PATCH /api/incidencias/:id)', () => {
  it('[US-21] CA1 resolver la última GRAVE devuelve el vehículo a DISPONIBLE en su estación', async () => {
    db.prepare("UPDATE incidencia SET estado = 'EN_REPARACION' WHERE vehiculo_id = 'B-060'").run();
    const id = idDe('B-060', 'FRENOS');

    const res = await resolver(id);

    expect(res.status).toBe(200);
    expect(incidencia(id).estado).toBe('RESUELTA');
    expect(new Date(incidencia(id).resueltaEn as string).getTime()).toBe(MARTES_0910.getTime());
    expect(vehiculo('B-060')).toMatchObject({ estado: 'DISPONIBLE', estacion: 'ST-08' });
  });

  it('[US-21] CA2 resolver una GRAVE mientras queda otra GRAVE sin resolver mantiene el vehículo AVERIADO', async () => {
    db.prepare("UPDATE incidencia SET estado = 'EN_REPARACION' WHERE vehiculo_id = 'B-060'").run();
    sembrarIncidencia('B-060', 'PINCHAZO', 'ABIERTA');
    const id = idDe('B-060', 'FRENOS');

    const res = await resolver(id);

    expect(res.status).toBe(200);
    expect(incidencia(id).estado).toBe('RESUELTA');
    expect(vehiculo('B-060').estado).toBe('AVERIADO');
  });

  it('[US-21] CA3 resolver una incidencia BATERIA pone la batería del patinete al 100 %', async () => {
    sembrarIncidencia('P-017', 'BATERIA', 'EN_REPARACION');
    expect(vehiculo('P-017').bateria).toBe(20);

    const res = await resolver(idDe('P-017', 'BATERIA'));

    expect(res.status).toBe(200);
    expect(vehiculo('P-017').bateria).toBe(100);
  });

  it('[US-21] CA4 resolver una LEVE no cambia un vehículo que no está AVERIADO', async () => {
    sembrarIncidencia('B-004', 'LUCES', 'EN_REPARACION');

    const res = await resolver(idDe('B-004', 'LUCES'));

    expect(res.status).toBe(200);
    expect(vehiculo('B-004')).toMatchObject({ estado: 'DISPONIBLE', estacion: 'ST-01' });
  });
});
