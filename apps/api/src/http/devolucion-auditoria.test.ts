import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { devolverEnZona, devolverVehiculo } from '../application/devolucion.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2, type Db } from '../infra/db.js';

// Auditoría de seguridad de E2 (#2, #3) y E3 (#5): el cuerpo de la devolución se estrecha con una unión de zod
// (estación o zona), y lectura, validación y escritura van en una sola transacción con la guarda de ADR-011.

const AHORA = new Date('2026-12-01T09:30:00+01:00');
const INICIO = '2026-12-01T09:10:00+01:00';

let db: Database;

function iniciarPrestamo(id: string, usuarioId: string, vehiculoId: string) {
  db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = ?").run(vehiculoId);
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
                           inicio, fin, minutos, estado, excedido)
     VALUES (?, ?, ?, ?, 'ST-01', NULL, ?, NULL, NULL, 'EN_CURSO', 0)`,
  ).run(id, `BC-${id.toUpperCase()}`, vehiculoId, usuarioId, new Date(INICIO).toISOString());
}

const devolver = (prestamoId: string, cuerpo: object) =>
  request(createApp({ db, ahora: () => AHORA })).post(`/api/prestamos/${prestamoId}/devolver`).send(cuerpo);

const estadoPrestamo = (id: string) =>
  (db.prepare('SELECT estado, fin FROM prestamo WHERE id = ?').get(id) as { estado: string; fin: string | null });
const vehiculo = (id: string) =>
  db.prepare('SELECT estado, estacion_id AS estacion, zona_id AS zona FROM vehiculo WHERE id = ?').get(id);

/**
 * Simula que otra escritura cierra el préstamo entre la lectura y el UPDATE: la lectura del préstamo
 * sigue viéndolo EN_CURSO, pero en la base ya está FINALIZADO. Solo la guarda `AND estado = 'EN_CURSO'` lo detecta.
 */
function conLecturaObsoleta(real: Database): Db {
  return new Proxy(real, {
    get(target, prop) {
      if (prop === 'prepare') {
        return (sql: string) => {
          const stmt = target.prepare(sql);
          if (!sql.includes('FROM prestamo WHERE id = ?')) return stmt;
          return { get: (...args: unknown[]) => ({ ...(stmt.get(...args) as object), estado: 'EN_CURSO' }) };
        };
      }
      const valor = Reflect.get(target, prop, target);
      return typeof valor === 'function' ? valor.bind(target) : valor;
    },
  }) as Db;
}

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  sembrarE2(db);
});

describe('[seguridad-E2 #2] cuerpo de POST /api/prestamos/:id/devolver: estación o zona', () => {
  it('con estación y zona a la vez responde 422 PETICION_INVALIDA y no escribe nada', async () => {
    iniciarPrestamo('pr01', 'u1', 'P-017');
    const res = await devolver('pr01', { usuarioId: 'u1', estacionId: 'ST-01', zonaId: 'Z-01' });

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ code: 'PETICION_INVALIDA', message: expect.any(String) });
    expect(estadoPrestamo('pr01').estado).toBe('EN_CURSO');
  });

  it('sin estación ni zona responde 422 PETICION_INVALIDA', async () => {
    iniciarPrestamo('pr01', 'u1', 'P-017');
    const res = await devolver('pr01', { usuarioId: 'u1' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
  });

  it('con una estación mal formada responde 422 y no la toma por zona', async () => {
    iniciarPrestamo('pr01', 'u1', 'P-017');
    const res = await devolver('pr01', { usuarioId: 'u1', estacionId: 'ST 01' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
  });

  it('con solo estación o solo zona sigue devolviendo 200', async () => {
    iniciarPrestamo('pr01', 'u1', 'B-010');
    iniciarPrestamo('pr02', 'u2', 'P-017');

    expect((await devolver('pr01', { usuarioId: 'u1', estacionId: 'ST-01' })).status).toBe(200);
    expect((await devolver('pr02', { usuarioId: 'u2', zonaId: 'Z-01' })).status).toBe(200);
  });
});

describe('[seguridad-E2 #3] devolución con el préstamo cerrado entre la lectura y la escritura (ADR-011)', () => {
  beforeEach(() => {
    iniciarPrestamo('pr01', 'u1', 'P-017');
    // Otra escritura ya lo cerró.
    db.prepare("UPDATE prestamo SET estado = 'FINALIZADO', fin = ? WHERE id = 'pr01'").run(AHORA.toISOString());
  });

  it('en estación devuelve NO_ENCONTRADO y no mueve el vehículo', () => {
    const antes = vehiculo('P-017');
    const resultado = devolverVehiculo(conLecturaObsoleta(db), 'pr01', 'u1', 'ST-01', AHORA);

    expect(resultado).toEqual({ ok: false, code: 'NO_ENCONTRADO' });
    expect(vehiculo('P-017')).toEqual(antes);
  });

  it('en zona libre devuelve NO_ENCONTRADO y no mueve el vehículo', () => {
    const antes = vehiculo('P-017');
    const resultado = devolverEnZona(conLecturaObsoleta(db), 'pr01', 'u1', 'Z-01', AHORA);

    expect(resultado).toEqual({ ok: false, code: 'NO_ENCONTRADO' });
    expect(vehiculo('P-017')).toEqual(antes);
  });
});
