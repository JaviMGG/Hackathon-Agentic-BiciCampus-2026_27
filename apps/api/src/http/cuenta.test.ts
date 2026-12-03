import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// [US-15] Consultar mi cuenta (E3 R8, R9). Madrid es UTC+1 en noviembre y diciembre.
// Usuarios semilla de E0: u1 sin bono, u2 con PLUS, u3 con excesos. El estado de otras historias se siembra en el test.

let db: Database;

const cuenta = (ahora: string, idRuta: string, usuarioId: string) =>
  request(createApp({ db, ahora: () => new Date(ahora) })).get(`/api/usuarios/${idRuta}/cuenta`).query({ usuarioId });

let seq = 0;
function sembrarPrestamo(p: {
  usuarioId: string;
  inicio: string;
  fin: string;
  excedido?: 0 | 1;
  importeCent?: number;
  recargoCent?: number;
}) {
  seq += 1;
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
       inicio, fin, minutos, estado, excedido, importe_cent, recargo_cent, bono_aplicado)
     VALUES (?, ?, 'B-010', ?, 'ST-01', 'ST-01', ?, ?, NULL, 'FINALIZADO', ?, ?, ?, NULL)`,
  ).run(
    `L-${seq}`,
    `BC-${String(seq).padStart(4, '0')}`,
    p.usuarioId,
    new Date(p.inicio).toISOString(),
    new Date(p.fin).toISOString(),
    p.excedido ?? 0,
    p.importeCent ?? 0,
    p.recargoCent ?? 0,
  );
}

/** u3 con dos préstamos excedidos devueltos el 2-nov y el 20-nov a las 10:00 (E3.Ejemplo "Bloqueo"). */
function excesosDeU3() {
  sembrarPrestamo({ usuarioId: 'u3', inicio: '2026-11-02T05:00:00+01:00', fin: '2026-11-02T10:00:00+01:00', excedido: 1 });
  sembrarPrestamo({ usuarioId: 'u3', inicio: '2026-11-20T05:00:00+01:00', fin: '2026-11-20T10:00:00+01:00', excedido: 1 });
}

beforeEach(() => {
  seq = 0;
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  sembrarE2(db);
});

describe('[US-15] GET /api/usuarios/:id/cuenta', () => {
  it('[US-15] CA1 con bloqueo activo, Mi cuenta muestra la fecha de fin', async () => {
    excesosDeU3();

    const res = await cuenta('2026-11-25T09:10:00+01:00', 'u3', 'u3');

    expect(res.status).toBe(200);
    expect(new Date(res.body.bloqueo.hasta).getTime()).toBe(new Date('2026-11-27T10:00:00+01:00').getTime());
  });

  it('[US-15] CA2 sin bloqueo, Mi cuenta no muestra fecha de fin', async () => {
    const res = await cuenta('2026-12-01T09:10:00+01:00', 'u1', 'u1');

    expect(res.status).toBe(200);
    expect(res.body.bloqueo).toBeNull();
  });

  it('[US-15] CA3 Mi cuenta muestra el total pagado hoy', async () => {
    sembrarPrestamo({ usuarioId: 'u1', inicio: '2026-12-01T07:00:00+01:00', fin: '2026-12-01T08:30:00+01:00', importeCent: 500, recargoCent: 500 });
    sembrarPrestamo({ usuarioId: 'u1', inicio: '2026-11-30T07:00:00+01:00', fin: '2026-11-30T08:30:00+01:00', importeCent: 300 });

    const res = await cuenta('2026-12-01T09:10:00+01:00', 'u1', 'u1');

    expect(res.status).toBe(200);
    expect(res.body.pagadoHoyCent).toBe(500);
  });

  it('[US-15] CA4 consultar la cuenta de otro usuario se rechaza', async () => {
    const res = await cuenta('2026-12-01T09:10:00+01:00', 'u1', 'u2');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('NO_ES_TITULAR');
  });
});
