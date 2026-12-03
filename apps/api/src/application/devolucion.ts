// Caso de uso: devolver un vehículo en una estación (US-7) o, si es un patinete, en una zona libre (US-9, CR1 C2–C6).
// Lee el estado, llama al dominio y guarda en una transacción. Las dos devoluciones cobran por el mismo camino.
import type { Bono, TipoBono } from '../domain/bonos.js';
import { cobrarPrestamo, pagadoEnDia, type CobroPrestamo, type CobroRegistrado } from '../domain/cobro.js';
import { devolucionesLibresRecientes, validarDevolucionLibre, type ErrorDevolucionLibre } from '../domain/devolucion-libre.js';
import { bateriaTrasDevolver, cerrarPrestamo, validarDevolucion, type ErrorDevolucion } from '../domain/devolucion.js';
import {
  estadoTrasDevolver,
  viajeSinCobro,
  type EstadoIncidencia,
  type Gravedad,
  type IncidenciaDelVehiculo,
} from '../domain/incidencias.js';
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

/** Incidencias del vehículo: deciden si queda AVERIADO (E4 R5) y si el viaje se cobra (E4 R7). */
function incidenciasDelVehiculo(db: Db, vehiculoId: string): IncidenciaDelVehiculo[] {
  return (
    db.prepare('SELECT usuario_id, gravedad, estado, creada_en FROM incidencia WHERE vehiculo_id = ?').all(vehiculoId) as Array<{
      usuario_id: string;
      gravedad: Gravedad;
      estado: EstadoIncidencia;
      creada_en: string;
    }>
  ).map((i) => ({ usuarioId: i.usuario_id, gravedad: i.gravedad, estado: i.estado, creadaEn: new Date(i.creada_en) }));
}

type Cobro = Omit<CobroPrestamo, 'excedido'>;

/** E4 R7: viaje no cobrado (`importeCent` 0 y sin recargo). */
const SIN_COBRO: Cobro = { importeCent: 0, recargoCent: 0, totalCent: 0, bonoAplicado: null };

/**
 * Único camino de cobro de las dos devoluciones (estación y zona libre). E4 R7 (US-18): si el titular reportó una
 * GRAVE con el préstamo EN_CURSO, el viaje no se cobra. Si no, E3: bonos del titular (R2), lo pagado hoy en tarifas
 * por el día natural de la devolución (R3) y cobrarPrestamo (US-12, recargos de US-13 y CR1 C5).
 */
function cobroDeDevolucion(
  db: Db,
  prestamo: FilaPrestamo,
  tipo: TipoVehiculo,
  incidencias: IncidenciaDelVehiculo[],
  now: Date,
  devolucionLibre: boolean,
): Cobro {
  const inicio = new Date(prestamo.inicio);
  if (viajeSinCobro({ usuarioId: prestamo.usuarioId, inicio }, incidencias, now)) return SIN_COBRO;

  const bonos = db.prepare('SELECT tipo, desde, hasta FROM bono WHERE usuario_id = ?').all(prestamo.usuarioId) as Bono[];
  const cobros = (
    db
      .prepare(
        "SELECT fin, importe_cent AS importeCent FROM prestamo WHERE usuario_id = ? AND estado = 'FINALIZADO' AND fin IS NOT NULL AND importe_cent IS NOT NULL",
      )
      .all(prestamo.usuarioId) as Array<{ fin: string; importeCent: number }>
  ).map((c): CobroRegistrado => ({ fin: new Date(c.fin), importeCent: c.importeCent }));
  const { importeCent, recargoCent, totalCent, bonoAplicado } = cobrarPrestamo({
    tipo,
    inicio,
    fin: now,
    bonos,
    pagadoHoyCent: pagadoEnDia(cobros, now),
    devolucionLibre,
  });
  return { importeCent, recargoCent, totalCent, bonoAplicado };
}

export function devolverVehiculo(
  db: Db,
  prestamoId: string,
  usuarioId: string,
  estacionId: string,
  now: Date,
): ResultadoDevolucion {
  // Lectura, validación y escritura en una única transacción (auditoría E2 #3): nada cambia entre lo leído y lo escrito.
  return db.transaction((): ResultadoDevolucion => {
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

    const { tipo, bateria } = db.prepare('SELECT tipo, bateria FROM vehiculo WHERE id = ?').get(prestamo.vehiculoId) as {
      tipo: TipoVehiculo;
      bateria: number | null;
    };
    const { minutos, excedido } = cerrarPrestamo({ inicio: new Date(prestamo.inicio), now });
    const fin = now.toISOString();

    // E4 R5 y R7 (US-18): las incidencias del vehículo deciden si queda AVERIADO y si el viaje se cobra.
    const incidencias = incidenciasDelVehiculo(db, prestamo.vehiculoId);
    const estadoFinal = estadoTrasDevolver(incidencias);
    const cobro = cobroDeDevolucion(db, prestamo, tipo, incidencias, now, false);

    // E2 R10: el préstamo se cierra y el vehículo vuelve a la estación de destino (R11: batería rebajada), DISPONIBLE
    // o AVERIADO si tiene una GRAVE sin resolver (E4 R5). El cobro es el de E3 o 0 si el titular reportó una GRAVE (E4 R7).
    // ADR-011: solo se cierra un préstamo que sigue EN_CURSO; si no cambia ninguna fila, no hay préstamo en curso (404).
    const cerrado = db
      .prepare(
        `UPDATE prestamo SET estado = 'FINALIZADO', fin = ?, estacion_destino_id = ?, minutos = ?, excedido = ?,
           importe_cent = ?, recargo_cent = ?, bono_aplicado = ?
         WHERE id = ? AND estado = 'EN_CURSO'`,
      )
      .run(fin, estacionId, minutos, excedido ? 1 : 0, cobro.importeCent, cobro.recargoCent, cobro.bonoAplicado, prestamo.id);
    if (cerrado.changes === 0) return { ok: false, code: 'NO_ENCONTRADO' };
    db.prepare('UPDATE vehiculo SET estado = ?, estacion_id = ?, zona_id = NULL, bateria = ? WHERE id = ?').run(
      estadoFinal,
      estacionId,
      bateriaTrasDevolver(bateria, minutos),
      prestamo.vehiculoId,
    );

    return {
      ok: true,
      prestamo: { id: prestamo.id, estado: 'FINALIZADO', minutos, excedido, estacionDestinoId: estacionId, inicio: prestamo.inicio, fin },
    };
  })();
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
  // Lectura, validación y escritura en una única transacción (auditoría E2 #3).
  return db.transaction((): ResultadoDevolucionEnZona => {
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

    // Mismo cobro que en estación, con el recargo de devolución libre (CR1 C5); E4 R7 también lo anula.
    const incidencias = incidenciasDelVehiculo(db, prestamo.vehiculoId);
    const cobro = cobroDeDevolucion(db, prestamo, vehiculo.tipo, incidencias, now, true);
    // E4 R5 en zona (US-18 CA9): con una GRAVE sin resolver queda AVERIADO en la zona, no FUERA_DE_ESTACION,
    // para que la recogida (US-11) no lo devuelva a servicio.
    const estadoFinal = estadoTrasDevolver(incidencias) === 'AVERIADO' ? 'AVERIADO' : 'FUERA_DE_ESTACION';

    // CR1 C4: el préstamo se cierra con su zona y el patinete se queda en ella, sin estación ni dock
    // (E2 R11: batería rebajada).
    // ADR-011: solo se cierra un préstamo que sigue EN_CURSO; si no cambia ninguna fila, no hay préstamo en curso (404).
    const cerrado = db
      .prepare(
        `UPDATE prestamo SET estado = 'FINALIZADO', fin = ?, estacion_destino_id = NULL, zona_destino_id = ?, minutos = ?,
           excedido = ?, importe_cent = ?, recargo_cent = ?, bono_aplicado = ?
         WHERE id = ? AND estado = 'EN_CURSO'`,
      )
      .run(fin, zonaId, minutos, excedido ? 1 : 0, cobro.importeCent, cobro.recargoCent, cobro.bonoAplicado, prestamo.id);
    if (cerrado.changes === 0) return { ok: false, code: 'NO_ENCONTRADO' };
    db.prepare('UPDATE vehiculo SET estado = ?, estacion_id = NULL, zona_id = ?, bateria = ? WHERE id = ?').run(
      estadoFinal,
      zonaId,
      bateriaTrasDevolver(vehiculo.bateria, minutos),
      prestamo.vehiculoId,
    );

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
  })();
}
