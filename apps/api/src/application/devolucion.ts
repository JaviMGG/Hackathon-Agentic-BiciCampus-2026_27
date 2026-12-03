// Caso de uso: devolver un vehículo en una estación (US-7) o, si es un patinete, en una zona libre (US-9, CR1 C2–C6).
// Lee el estado, llama al dominio y guarda en una transacción.
import type { Bono, TipoBono } from '../domain/bonos.js';
import { cobrarPrestamo, pagadoEnDia, type CobroRegistrado } from '../domain/cobro.js';
import { devolucionesLibresRecientes, validarDevolucionLibre, type ErrorDevolucionLibre } from '../domain/devolucion-libre.js';
import { bateriaTrasDevolver, cerrarPrestamo, validarDevolucion, type ErrorDevolucion } from '../domain/devolucion.js';
import type { TipoVehiculo } from '../domain/tarifas.js';
import type { Db } from '../infra/db.js';

export interface PrestamoDevuelto {
  id: string;
  estado: 'FINALIZADO';
  minutos: number;
  excedido: boolean;
  estacionDestinoId: string;
  inicio: string;
  fin: string;
}

export type ResultadoDevolucion =
  | { ok: true; prestamo: PrestamoDevuelto }
  | { ok: false; code: ErrorDevolucion | 'NO_ENCONTRADO' | 'PETICION_INVALIDA' };

/** US-9: préstamo cerrado en una zona libre, con su cobro (E3 y CR1 C5). */
export interface PrestamoDevueltoEnZona {
  id: string;
  estado: 'FINALIZADO';
  minutos: number;
  excedido: boolean;
  zonaDestinoId: string;
  inicio: string;
  fin: string;
  importeCent: number;
  recargoCent: number;
  totalCent: number;
  bonoAplicado: TipoBono | null;
}

export type ResultadoDevolucionEnZona =
  | { ok: true; prestamo: PrestamoDevueltoEnZona }
  | { ok: false; code: ErrorDevolucionLibre | 'PETICION_INVALIDA' };

interface FilaPrestamo {
  id: string;
  usuarioId: string;
  vehiculoId: string;
  inicio: string;
  estado: string;
}

/** Comprobaciones comunes a las dos devoluciones: usuario (422) y préstamo (404). */
function prestamoADevolver(
  db: Db,
  prestamoId: string,
  usuarioId: string,
): { ok: true; prestamo: FilaPrestamo } | { ok: false; code: 'NO_ENCONTRADO' | 'PETICION_INVALIDA' } {
  const usuario = db.prepare('SELECT id FROM usuario WHERE id = ?').get(usuarioId);
  if (!usuario) return { ok: false, code: 'PETICION_INVALIDA' };

  const prestamo = db
    .prepare('SELECT id, usuario_id AS usuarioId, vehiculo_id AS vehiculoId, inicio, estado FROM prestamo WHERE id = ?')
    .get(prestamoId) as FilaPrestamo | undefined;
  if (!prestamo) return { ok: false, code: 'NO_ENCONTRADO' };
  // ADR-011 (US-7 CA20): para su titular, un préstamo ya cerrado es «no hay préstamo en curso con ese id» → 404;
  // a cualquier otro le sigue contestando R7, primera regla de la tabla. Sin esta guarda se volvería a cerrar.
  if (prestamo.usuarioId === usuarioId && prestamo.estado !== 'EN_CURSO') return { ok: false, code: 'NO_ENCONTRADO' };
  return { ok: true, prestamo };
}

export function devolverVehiculo(
  db: Db,
  prestamoId: string,
  usuarioId: string,
  estacionId: string,
  now: Date,
): ResultadoDevolucion {
  const leido = prestamoADevolver(db, prestamoId, usuarioId);
  if (!leido.ok) return leido;
  const { prestamo } = leido;

  const estacion = db.prepare('SELECT capacidad, activa FROM estacion WHERE id = ?').get(estacionId) as
    | { capacidad: number; activa: number }
    | undefined;
  const { n: ocupados } = db.prepare('SELECT COUNT(*) AS n FROM vehiculo WHERE estacion_id = ?').get(estacionId) as {
    n: number;
  };

  const error = validarDevolucion({
    prestamo,
    usuarioId,
    estacion: estacion ? { capacidad: estacion.capacidad, activa: estacion.activa === 1 } : null,
    ocupados,
  });
  if (error) return { ok: false, code: error };

  const { bateria } = db.prepare('SELECT bateria FROM vehiculo WHERE id = ?').get(prestamo.vehiculoId) as {
    bateria: number | null;
  };
  const { minutos, excedido } = cerrarPrestamo({ inicio: new Date(prestamo.inicio), now });
  const fin = now.toISOString();

  // E2 R10: el préstamo se cierra y el vehículo vuelve DISPONIBLE a la estación de destino (R11: batería rebajada).
  db.transaction(() => {
    db.prepare(
      `UPDATE prestamo SET estado = 'FINALIZADO', fin = ?, estacion_destino_id = ?, minutos = ?, excedido = ?
       WHERE id = ?`,
    ).run(fin, estacionId, minutos, excedido ? 1 : 0, prestamo.id);
    db.prepare("UPDATE vehiculo SET estado = 'DISPONIBLE', estacion_id = ?, zona_id = NULL, bateria = ? WHERE id = ?").run(
      estacionId,
      bateriaTrasDevolver(bateria, minutos),
      prestamo.vehiculoId,
    );
  })();

  return {
    ok: true,
    prestamo: { id: prestamo.id, estado: 'FINALIZADO', minutos, excedido, estacionDestinoId: estacionId, inicio: prestamo.inicio, fin },
  };
}

/**
 * US-9: devolución libre en una zona (CR1 C2–C6). Orden de CR1: NO_ES_TITULAR → DEVOLUCION_LIBRE_NO_PERMITIDA
 * → zona inexistente (404) → ZONA_PROHIBIDA → DEVOLUCION_LIBRE_BLOQUEADA. Un rechazo no escribe nada.
 */
export function devolverEnZona(
  db: Db,
  prestamoId: string,
  usuarioId: string,
  zonaId: string,
  now: Date,
): ResultadoDevolucionEnZona {
  const leido = prestamoADevolver(db, prestamoId, usuarioId);
  if (!leido.ok) return leido;
  const { prestamo } = leido;

  const vehiculo = db.prepare('SELECT tipo, bateria FROM vehiculo WHERE id = ?').get(prestamo.vehiculoId) as {
    tipo: TipoVehiculo;
    bateria: number | null;
  };
  const zona = db.prepare('SELECT tipo FROM zona WHERE id = ?').get(zonaId) as { tipo: 'LIBRE' | 'PROHIBIDA' } | undefined;
  // CR1 C6: una devolución libre es un préstamo finalizado con zona de destino; cuenta por su `fin`.
  const finesLibres = (
    db
      .prepare(
        "SELECT fin FROM prestamo WHERE usuario_id = ? AND estado = 'FINALIZADO' AND zona_destino_id IS NOT NULL AND fin IS NOT NULL",
      )
      .all(usuarioId) as Array<{ fin: string }>
  ).map((f) => new Date(f.fin));

  const error = validarDevolucionLibre({
    prestamo,
    usuarioId,
    vehiculoTipo: vehiculo.tipo,
    zona: zona ?? null,
    libresRecientes: devolucionesLibresRecientes(finesLibres, now),
  });
  if (error) return { ok: false, code: error };

  const { minutos, excedido } = cerrarPrestamo({ inicio: new Date(prestamo.inicio), now });
  const fin = now.toISOString();

  // E3 R2: bonos del usuario; E3 R3: lo pagado hoy en tarifas (importe sin recargos) por el día natural de la devolución.
  const bonos = db.prepare('SELECT tipo, desde, hasta FROM bono WHERE usuario_id = ?').all(usuarioId) as Bono[];
  const cobros = (
    db
      .prepare(
        "SELECT fin, importe_cent AS importeCent FROM prestamo WHERE usuario_id = ? AND estado = 'FINALIZADO' AND fin IS NOT NULL AND importe_cent IS NOT NULL",
      )
      .all(usuarioId) as Array<{ fin: string; importeCent: number }>
  ).map((c): CobroRegistrado => ({ fin: new Date(c.fin), importeCent: c.importeCent }));
  const cobro = cobrarPrestamo({
    tipo: vehiculo.tipo,
    inicio: new Date(prestamo.inicio),
    fin: now,
    bonos,
    pagadoHoyCent: pagadoEnDia(cobros, now),
    devolucionLibre: true,
  });

  // CR1 C4: el préstamo se cierra con su zona y el patinete queda FUERA_DE_ESTACION en ella, sin estación ni dock
  // (E2 R11: batería rebajada).
  db.transaction(() => {
    db.prepare(
      `UPDATE prestamo SET estado = 'FINALIZADO', fin = ?, estacion_destino_id = NULL, zona_destino_id = ?, minutos = ?,
         excedido = ?, importe_cent = ?, recargo_cent = ?, bono_aplicado = ?
       WHERE id = ?`,
    ).run(fin, zonaId, minutos, excedido ? 1 : 0, cobro.importeCent, cobro.recargoCent, cobro.bonoAplicado, prestamo.id);
    db.prepare("UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = ?, bateria = ? WHERE id = ?").run(
      zonaId,
      bateriaTrasDevolver(vehiculo.bateria, minutos),
      prestamo.vehiculoId,
    );
  })();

  return {
    ok: true,
    prestamo: {
      id: prestamo.id,
      estado: 'FINALIZADO',
      minutos,
      excedido,
      zonaDestinoId: zonaId,
      inicio: prestamo.inicio,
      fin,
      importeCent: cobro.importeCent,
      recargoCent: cobro.recargoCent,
      totalCent: cobro.totalCent,
      bonoAplicado: cobro.bonoAplicado,
    },
  };
}
