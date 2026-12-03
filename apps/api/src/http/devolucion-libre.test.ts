import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// [US-9] Devolver un patinete en zona libre (CR1 C2–C6, E2 R7, ADR-009).
// Comparte endpoint con US-7: POST /api/prestamos/:id/devolver con { usuarioId, zonaId }.
// Cada test parte de la semilla de E1 (con las zonas de CR1) + usuarios u1–u5 sobre una base en memoria nueva.
// La hora se inyecta en createApp (ADR-007); Europe/Madrid en invierno es UTC+1.

// HTTP de los códigos nuevos de CR1: propuesta pendiente de confirmar con un coach (ADR-004, ver proposal.md).
const HTTP = { ZONA_PROHIBIDA: 409, DEVOLUCION_LIBRE_BLOQUEADA: 409, DEVOLUCION_LIBRE_NO_PERMITIDA: 422 } as const;

const PRESTAMO = 'pr01';
const dia = (hora: string) => `2026-12-01T${hora}+01:00`;
const iso = (local: string) => new Date(`${local}+01:00`).toISOString();

let db: Database;

function devolver(ahora: string, prestamoId: string, cuerpo: unknown) {
  const app = createApp({ db, ahora: () => new Date(ahora) });
  return request(app).post(`/api/prestamos/${prestamoId}/devolver`).send(cuerpo as object);
}

/** Préstamo EN_CURSO de `usuarioId` con `vehiculoId`, que pasa a EN_USO y sale de su estación. */
function iniciarPrestamo(usuarioId: string, vehiculoId: string, inicio: string, id: string = PRESTAMO) {
  db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = ?").run(vehiculoId);
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
                           zona_destino_id, inicio, fin, minutos, estado, excedido,
                           importe_cent, recargo_cent, bono_aplicado)
     VALUES (?, ?, ?, ?, 'ST-01', NULL, NULL, ?, NULL, NULL, 'EN_CURSO', 0, NULL, NULL, NULL)`,
  ).run(id, `BC-${id.toUpperCase()}`, vehiculoId, usuarioId, new Date(inicio).toISOString());
}

/** Préstamo ya FINALIZADO de `usuarioId`. Con `zonaId` es una devolución libre; con `estacionId`, una en estación. */
function finalizado(
  id: string,
  usuarioId: string,
  fin: string,
  destino: { zonaId: string } | { estacionId: string },
  cobro: { importeCent: number; recargoCent: number } = { importeCent: 0, recargoCent: 0 },
) {
  const zona = 'zonaId' in destino ? destino.zonaId : null;
  const estacion = 'estacionId' in destino ? destino.estacionId : null;
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
                           zona_destino_id, inicio, fin, minutos, estado, excedido,
                           importe_cent, recargo_cent, bono_aplicado)
     VALUES (?, ?, 'P-018', ?, 'ST-01', ?, ?, ?, ?, 10, 'FINALIZADO', 0, ?, ?, NULL)`,
  ).run(id, `BC-${id.toUpperCase()}`, usuarioId, estacion, zona, iso(fin.replace(/T.*$/, 'T07:00:00')), iso(fin), cobro.importeCent, cobro.recargoCent);
}

type FilaPrestamo = { estado: string; zona: string | null; importe: number | null; recargo: number | null };
const prestamo = (id: string = PRESTAMO) =>
  db
    .prepare('SELECT estado, zona_destino_id AS zona, importe_cent AS importe, recargo_cent AS recargo FROM prestamo WHERE id = ?')
    .get(id) as FilaPrestamo;

type FilaVehiculo = { estado: string; estacion: string | null; zona: string | null; bateria: number | null };
const vehiculo = (id: string) =>
  db
    .prepare('SELECT estado, estacion_id AS estacion, zona_id AS zona, bateria FROM vehiculo WHERE id = ?')
    .get(id) as FilaVehiculo;

const sigueEnCurso = (vehiculoId: string) => {
  expect(prestamo().estado).toBe('EN_CURSO');
  expect(vehiculo(vehiculoId).estado).toBe('EN_USO');
};

/** Tres devoluciones libres de u2 en los últimos 7 días del reloj (1-dic, 09:50). */
const tresLibresDeU2 = () => {
  finalizado('l1', 'u2', '2026-11-28T10:00:00', { zonaId: 'Z-01' });
  finalizado('l2', 'u2', '2026-11-29T10:00:00', { zonaId: 'Z-01' });
  finalizado('l3', 'u2', '2026-11-30T10:00:00', { zonaId: 'Z-03' });
};

beforeEach(() => {
  db = abrirBaseDeDatos();
  sembrarE1(db);
  sembrarE2(db);
});

describe('[US-9] POST /api/prestamos/:id/devolver con zonaId', () => {
  it('[US-9] CA1 devolución libre de P-017 en la Explanada del Ágora', async () => {
    iniciarPrestamo('u1', 'P-017', dia('09:40:00'));

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', zonaId: 'Z-01' });

    expect(res.status).toBe(200);
    expect(res.body.prestamo).toMatchObject({ importeCent: 200, recargoCent: 100, totalCent: 300 });
    expect(prestamo()).toMatchObject({ estado: 'FINALIZADO', zona: 'Z-01' });
    expect(vehiculo('P-017')).toEqual({ estado: 'FUERA_DE_ESTACION', estacion: null, zona: 'Z-01', bateria: 17 });
  });

  it('[US-9] CA2 devolver en la zona peatonal se rechaza y el préstamo sigue en curso (ZONA_PROHIBIDA)', async () => {
    iniciarPrestamo('u1', 'P-017', dia('09:40:00'));

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', zonaId: 'Z-02' });

    expect(res.status).toBe(HTTP.ZONA_PROHIBIDA);
    expect(res.body.code).toBe('ZONA_PROHIBIDA');
    sigueEnCurso('P-017');
  });

  it('[US-9] CA3 una bici no puede devolverse en zona libre (DEVOLUCION_LIBRE_NO_PERMITIDA)', async () => {
    iniciarPrestamo('u1', 'B-001', dia('09:40:00'));

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', zonaId: 'Z-01' });

    expect(res.status).toBe(HTTP.DEVOLUCION_LIBRE_NO_PERMITIDA);
    expect(res.body.code).toBe('DEVOLUCION_LIBRE_NO_PERMITIDA');
    sigueEnCurso('B-001');
  });

  it('[US-9] CA4 si fallan la devolución libre no permitida y la zona prohibida se devuelve la primera', async () => {
    iniciarPrestamo('u1', 'B-001', dia('09:40:00'));

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', zonaId: 'Z-02' });

    expect(res.status).toBe(HTTP.DEVOLUCION_LIBRE_NO_PERMITIDA);
    expect(res.body.code).toBe('DEVOLUCION_LIBRE_NO_PERMITIDA');
  });

  it('[US-9] CA5 si el devolvedor no es el titular falla antes que la regla de zona (NO_ES_TITULAR)', async () => {
    iniciarPrestamo('u1', 'P-017', dia('09:40:00'));

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u2', zonaId: 'Z-02' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('NO_ES_TITULAR');
  });

  it('[US-9] CA6 un usuario con BONO_PLUS paga el recargo completo sobre el importe con descuento', async () => {
    db.prepare("DELETE FROM bono WHERE usuario_id = 'u2'").run();
    db.prepare("INSERT INTO bono (usuario_id, tipo, desde, hasta) VALUES ('u2', 'PLUS', '2026-11-15', '2026-12-14')").run();
    iniciarPrestamo('u2', 'P-004', dia('09:50:00'));

    const res = await devolver(dia('10:00:00'), PRESTAMO, { usuarioId: 'u2', zonaId: 'Z-03' });

    expect(res.status).toBe(200);
    expect(res.body.prestamo).toMatchObject({ importeCent: 100, recargoCent: 100, totalCent: 200 });
  });

  it('[US-9] CA7 el recargo de devolución libre no cuenta para el tope diario', async () => {
    finalizado('a1', 'u1', dia('08:30:00').replace('+01:00', ''), { zonaId: 'Z-01' }, { importeCent: 500, recargoCent: 100 });
    iniciarPrestamo('u1', 'P-017', dia('09:40:00'));

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', zonaId: 'Z-01' });

    expect(res.status).toBe(200);
    expect(res.body.prestamo).toMatchObject({ importeCent: 100, recargoCent: 100, totalCent: 200 });
  });

  it('[US-9] CA8 la cuarta devolución libre en 7 días se rechaza (DEVOLUCION_LIBRE_BLOQUEADA)', async () => {
    tresLibresDeU2();
    iniciarPrestamo('u2', 'P-004', dia('09:40:00'));

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u2', zonaId: 'Z-01' });

    expect(res.status).toBe(HTTP.DEVOLUCION_LIBRE_BLOQUEADA);
    expect(res.body.code).toBe('DEVOLUCION_LIBRE_BLOQUEADA');
    sigueEnCurso('P-004');
  });

  it('[US-9] CA9 la tercera devolución libre en 7 días se acepta (valor límite)', async () => {
    finalizado('l1', 'u2', '2026-11-28T10:00:00', { zonaId: 'Z-01' });
    finalizado('l2', 'u2', '2026-11-29T10:00:00', { zonaId: 'Z-01' });
    iniciarPrestamo('u2', 'P-004', dia('09:40:00'));

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u2', zonaId: 'Z-01' });

    expect(res.status).toBe(200);
    expect(prestamo().estado).toBe('FINALIZADO');
  });

  it('[US-9] CA10 una devolución libre de hace más de 7 días no cuenta', async () => {
    finalizado('l1', 'u2', '2026-11-29T10:00:00', { zonaId: 'Z-01' });
    finalizado('l2', 'u2', '2026-11-30T10:00:00', { zonaId: 'Z-01' });
    finalizado('l0', 'u2', '2026-11-23T09:00:00', { zonaId: 'Z-03' }); // hace 8 días
    iniciarPrestamo('u2', 'P-004', dia('09:40:00'));

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u2', zonaId: 'Z-01' });

    expect(res.status).toBe(200);
    expect(prestamo().estado).toBe('FINALIZADO');
  });

  it('[US-9] CA11 las devoluciones en estación no cuentan para el máximo', async () => {
    finalizado('e1', 'u2', '2026-11-28T10:00:00', { estacionId: 'ST-05' });
    finalizado('e2', 'u2', '2026-11-29T10:00:00', { estacionId: 'ST-05' });
    finalizado('e3', 'u2', '2026-11-30T10:00:00', { estacionId: 'ST-02' });
    iniciarPrestamo('u2', 'P-004', dia('09:40:00'));

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u2', zonaId: 'Z-01' });

    expect(res.status).toBe(200);
    expect(prestamo().estado).toBe('FINALIZADO');
  });

  it('[US-9] CA12 si fallan la zona prohibida y el máximo de devoluciones libres se devuelve la zona', async () => {
    tresLibresDeU2();
    iniciarPrestamo('u2', 'P-004', dia('09:40:00'));

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u2', zonaId: 'Z-02' });

    expect(res.status).toBe(HTTP.ZONA_PROHIBIDA);
    expect(res.body.code).toBe('ZONA_PROHIBIDA');
  });

  it('[US-9] CA13 devolver en una zona que no existe devuelve 404 NO_ENCONTRADO', async () => {
    iniciarPrestamo('u1', 'P-017', dia('09:40:00'));

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', zonaId: 'Z-99' });

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NO_ENCONTRADO');
    sigueEnCurso('P-017');
  });

  it('[US-9] CA14 indicar a la vez estación y zona se rechaza con PETICION_INVALIDA', async () => {
    iniciarPrestamo('u1', 'P-017', dia('09:40:00'));

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05', zonaId: 'Z-01' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    sigueEnCurso('P-017');
  });
});
