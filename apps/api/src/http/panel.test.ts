import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1 } from '../infra/db.js';

// [US-22] Consultar el panel de flota (E4.Panel + CR2 W11, que añade CA9–CA11).
// Reloj fijo: martes 1-dic-2026, 09:10 Madrid (CET = UTC+1) = 08:10Z; en CA10 y CA11, 09:00 Madrid = 08:00Z.
// El estado de otras historias (préstamos, incidencias, tareas) se prepara en el propio test.
// Usuarios semilla de E0: u1 USUARIO · u4 OPERARIO · u5 GESTOR.

let db: Database;
const RELOJ = new Date(Date.UTC(2026, 11, 1, 8, 10));
const RELOJ_0900 = new Date(Date.UTC(2026, 11, 1, 8, 0));

const panel = (usuarioId: string, ahora: Date = RELOJ) =>
  request(createApp({ db, ahora: () => ahora })).get('/api/panel').query({ usuarioId });

let seq = 0;
function sembrarPrestamo(p: {
  vehiculoId?: string;
  estacionOrigenId?: string;
  inicio: string;
  fin?: string | null;
  estado?: 'EN_CURSO' | 'FINALIZADO';
  importeCent?: number;
  recargoCent?: number;
}) {
  seq += 1;
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
       inicio, fin, minutos, estado, excedido, importe_cent, recargo_cent, bono_aplicado)
     VALUES (?, ?, ?, 'u1', ?, NULL, ?, ?, NULL, ?, 0, ?, ?, NULL)`,
  ).run(
    `L-${seq}`,
    `BC-${String(seq).padStart(4, '0')}`,
    p.vehiculoId ?? 'B-001',
    p.estacionOrigenId ?? 'ST-01',
    p.inicio,
    p.fin ?? null,
    p.estado ?? 'FINALIZADO',
    p.importeCent ?? 0,
    p.recargoCent ?? 0,
  );
}

/** Dato semilla de E4: incidencia GRAVE de FRENOS sobre B-060, reportada por u2 el 29-nov-2026. */
function sembrarIncidenciaSemilla(estado: 'ABIERTA' | 'EN_REPARACION' = 'ABIERTA') {
  db.prepare(
    `INSERT INTO incidencia (id, vehiculo_id, usuario_id, tipo, gravedad, descripcion, estado, creada_en, resuelta_en)
     VALUES ('I-1', 'B-060', 'u2', 'FRENOS', 'GRAVE', 'Freno trasero sin respuesta', ?, '2026-11-29T10:00:00.000Z', NULL)`,
  ).run(estado);
}

function sembrarTarea(id: string, estado: string, creadaEn = '2026-12-01T07:00:00.000Z', hechaEn: string | null = null) {
  db.prepare(
    `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
     VALUES (?, 'REPONER', 'ST-07', NULL, 4, 'MEDIA', ?, ?, ?, ?)`,
  ).run(id, estado, estado === 'ASIGNADA' || estado === 'HECHA' ? 'u4' : null, creadaEn, hechaEn);
}

/** Tarea HECHA que tardó `minutos` y se completó en `hechaEn` (UTC). */
function tareaHecha(id: string, hechaEn: string, minutos: number) {
  const creada = new Date(new Date(hechaEn).getTime() - minutos * 60_000).toISOString();
  sembrarTarea(id, 'HECHA', creada, hechaEn);
}

beforeEach(() => {
  seq = 0;
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
});

describe('[US-22] GET /api/panel', () => {
  it('[US-22] CA1 un USUARIO no puede ver el panel', async () => {
    const res = await panel('u1');

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-22] CA2 el panel con los datos semilla', async () => {
    sembrarIncidenciaSemilla('ABIERTA');

    const res = await panel('u5');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      disponibilidadPct: 100,
      disponibles: 79,
      flotaOperativa: 79,
      viajesHoy: 0,
      ingresosHoyCent: 0,
      incidenciasAbiertas: { total: 1, grave: 1, leve: 0 },
      topEstaciones: [],
    });
  });

  it('[US-22] CA3 un viaje de hoy baja la disponibilidad y cuenta como viaje', async () => {
    sembrarIncidenciaSemilla('ABIERTA');
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = 'B-001'").run();
    sembrarPrestamo({ vehiculoId: 'B-001', inicio: '2026-12-01T07:00:00.000Z', estado: 'EN_CURSO' }); // 08:00 Madrid

    const res = await panel('u5');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ disponibilidadPct: 98.7, disponibles: 78, flotaOperativa: 79, viajesHoy: 1 });
  });

  it('[US-22] CA4 las incidencias abiertas cuentan ABIERTA y EN_REPARACION', async () => {
    sembrarIncidenciaSemilla('EN_REPARACION');

    const res = await panel('u5');

    expect(res.status).toBe(200);
    expect(res.body.incidenciasAbiertas).toEqual({ total: 1, grave: 1, leve: 0 });
  });

  it('[US-22] CA5 los ingresos de hoy suman importe y recargo de los préstamos finalizados hoy', async () => {
    sembrarPrestamo({ inicio: '2026-12-01T06:50:00.000Z', fin: '2026-12-01T07:30:00.000Z', importeCent: 150, recargoCent: 500 });
    sembrarPrestamo({ inicio: '2026-12-01T06:55:00.000Z', fin: '2026-12-01T07:40:00.000Z', importeCent: 200, recargoCent: 0 });
    sembrarPrestamo({ inicio: '2026-11-30T09:00:00.000Z', fin: '2026-11-30T09:30:00.000Z', importeCent: 999, recargoCent: 0 });

    const res = await panel('u5');

    expect(res.status).toBe(200);
    expect(res.body.ingresosHoyCent).toBe(850);
  });

  it('[US-22] CA6 el top 3 muestra las 3 estaciones con más salidas de los últimos 7 días', async () => {
    const salidas = (estacion: string, n: number, inicio: string) => {
      for (let i = 0; i < n; i++) sembrarPrestamo({ estacionOrigenId: estacion, inicio, fin: inicio });
    };
    salidas('ST-01', 4, '2026-11-29T10:00:00.000Z');
    salidas('ST-02', 3, '2026-11-29T10:00:00.000Z');
    salidas('ST-03', 2, '2026-11-29T10:00:00.000Z');
    salidas('ST-04', 1, '2026-11-29T10:00:00.000Z');
    salidas('ST-05', 5, '2026-11-20T10:00:00.000Z'); // fuera de los últimos 7 días

    const res = await panel('u5');

    expect(res.status).toBe(200);
    expect(res.body.topEstaciones).toEqual([
      { estacionId: 'ST-01', salidas: 4 },
      { estacionId: 'ST-02', salidas: 3 },
      { estacionId: 'ST-03', salidas: 2 },
    ]);
  });

  it('[US-22] CA9 tareas abiertas cuenta PENDIENTE y ASIGNADA', async () => {
    sembrarTarea('T-1', 'PENDIENTE');
    sembrarTarea('T-2', 'PENDIENTE');
    sembrarTarea('T-3', 'ASIGNADA');
    tareaHecha('T-4', '2026-12-01T07:30:00.000Z', 30);
    sembrarTarea('T-5', 'CANCELADA');

    const res = await panel('u5');

    expect(res.status).toBe(200);
    expect(res.body.tareasAbiertas).toBe(3);
  });

  it('[US-22] CA10 tiempo medio de resolución en minutos de las HECHA de los últimos 7 días', async () => {
    tareaHecha('T-1', '2026-11-29T08:30:00.000Z', 30);
    tareaHecha('T-2', '2026-11-29T10:45:00.000Z', 45);

    const res = await panel('u5', RELOJ_0900);

    expect(res.status).toBe(200);
    expect(res.body.tiempoMedioResolucionMin).toBe(38);
  });

  it('[US-22] CA11 una tarea HECHA hace más de 7 días no cuenta', async () => {
    tareaHecha('T-1', '2026-11-23T10:00:00.000Z', 100);
    tareaHecha('T-2', '2026-11-29T08:30:00.000Z', 30);

    const res = await panel('u5', RELOJ_0900);

    expect(res.status).toBe(200);
    expect(res.body.tiempoMedioResolucionMin).toBe(30);
  });
});
