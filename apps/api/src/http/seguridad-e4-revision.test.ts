import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1 } from '../infra/db.js';

// [SEG-E4] Correcciones de la revisión de seguridad (informes seguridad-E1..E4).
// Reloj fijo: martes 1-dic-2026, 10:00 Madrid = 09:00Z. u4 es OPERARIO.

let db: Database;
const RELOJ = new Date(Date.UTC(2026, 11, 1, 9, 0));
const app = () => createApp({ db, ahora: () => RELOJ });

function sembrarTarea(tipo: 'REPONER' | 'RECARGAR', estacionId: string | null, vehiculoId: string | null) {
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES ('T-1', ?, ?, ?, NULL, 'MEDIA', 'ASIGNADA', 'u4', '2026-12-01T07:00:00.000Z', NULL)`,
  ).run(tipo, estacionId, vehiculoId);
}

const completar = (cuerpo: Record<string, unknown>) =>
  request(app()).post('/api/tareas/T-1/completar').send({ usuarioId: 'u4', ...cuerpo });

beforeEach(() => {
  db = abrirBaseDeDatos();
  sembrarE1(db);
});

describe('[SEG-E4] errores de cuerpo de express.json()', () => {
  it('[SEG-E4] CA1 un cuerpo demasiado grande (413) responde 422 PETICION_INVALIDA, no 500', async () => {
    const grande = JSON.stringify({ descripcion: 'x'.repeat(200 * 1024) });

    const res = await request(createApp()).post('/api/health').set('Content-Type', 'application/json').send(grande);

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(Object.keys(res.body).sort()).toEqual(['code', 'message']);
  });
});

describe('[SEG-E4] completar RECARGAR', () => {
  it('[SEG-E4] CA2 recargar una bici responde 422 TIPO_NO_APLICABLE y no le pone batería', async () => {
    const bici = (db.prepare("SELECT id FROM vehiculo WHERE tipo = 'BICI' AND estado = 'DISPONIBLE' LIMIT 1").get() as { id: string }).id;
    sembrarTarea('RECARGAR', null, bici);

    const res = await completar({});

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('TIPO_NO_APLICABLE');
    const { bateria } = db.prepare('SELECT bateria FROM vehiculo WHERE id = ?').get(bici) as { bateria: number | null };
    expect(bateria).toBeNull();
  });

  it('[SEG-E4] CA3 recargar un patinete EN_USO responde 409 VEHICULO_NO_DISPONIBLE', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL, bateria = 40 WHERE id = 'P-018'").run();
    sembrarTarea('RECARGAR', null, 'P-018');

    const res = await completar({});

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    const { bateria } = db.prepare("SELECT bateria FROM vehiculo WHERE id = 'P-018'").get() as { bateria: number };
    expect(bateria).toBe(40);
  });
});

describe('[SEG-E4] completar REPONER con origen igual al destino', () => {
  it('[SEG-E4] CA4 origenId igual a la estación de la tarea responde 422 PETICION_INVALIDA', async () => {
    sembrarTarea('REPONER', 'ST-07', null);

    const res = await completar({ origenId: 'ST-07', vehiculoIds: ['P-001'] });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    const { estado } = db.prepare("SELECT estado FROM tarea WHERE id = 'T-1'").get() as { estado: string };
    expect(estado).toBe('ASIGNADA');
  });
});
