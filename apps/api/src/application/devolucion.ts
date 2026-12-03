// Caso de uso: devolver un vehículo en una estación (US-7). Lee el estado, llama al dominio y guarda en una transacción.
import { cobrarPrestamo, pagadoEnDia, type CobroPrestamo } from '../domain/cobro.js';
import { bateriaTrasDevolver, cerrarPrestamo, validarDevolucion, type ErrorDevolucion } from '../domain/devolucion.js';
import { estadoTrasDevolver, viajeSinCobro, type EstadoIncidencia, type Gravedad } from '../domain/incidencias.js';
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

interface FilaPrestamo {
  id: string;
  usuarioId: string;
  vehiculoId: string;
  inicio: string;
  estado: string;
}

/** E4 R7: viaje no cobrado (`importeCent` 0 y sin recargo). */
const SIN_COBRO: CobroPrestamo = { importeCent: 0, recargoCent: 0, totalCent: 0, bonoAplicado: null };

/** Tarifas ya cobradas al usuario (préstamos FINALIZADO con importe), para el tope diario de E3 R3. */
function cobrosDelUsuario(db: Db, usuarioId: string) {
  return (
    db
      .prepare("SELECT fin, importe_cent FROM prestamo WHERE usuario_id = ? AND estado = 'FINALIZADO' AND importe_cent IS NOT NULL")
      .all(usuarioId) as Array<{ fin: string; importe_cent: number }>
  ).map((p) => ({ fin: new Date(p.fin), importeCent: p.importe_cent }));
}

export function devolverVehiculo(
  db: Db,
  prestamoId: string,
  usuarioId: string,
  estacionId: string,
  now: Date,
): ResultadoDevolucion {
  const usuario = db.prepare('SELECT id FROM usuario WHERE id = ?').get(usuarioId);
  if (!usuario) return { ok: false, code: 'PETICION_INVALIDA' };

  const prestamo = db
    .prepare('SELECT id, usuario_id AS usuarioId, vehiculo_id AS vehiculoId, inicio, estado FROM prestamo WHERE id = ?')
    .get(prestamoId) as FilaPrestamo | undefined;
  if (!prestamo) return { ok: false, code: 'NO_ENCONTRADO' };
  // E2 no da código para devolver un préstamo ya cerrado. Para su titular no hay préstamo en curso con ese id
  // (404, ADR-009); a cualquier otro le sigue contestando R7, primera regla de la tabla.
  if (prestamo.usuarioId === usuarioId && prestamo.estado !== 'EN_CURSO') return { ok: false, code: 'NO_ENCONTRADO' };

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
  const incidencias = (
    db.prepare('SELECT usuario_id, gravedad, estado, creada_en FROM incidencia WHERE vehiculo_id = ?').all(prestamo.vehiculoId) as Array<{
      usuario_id: string;
      gravedad: Gravedad;
      estado: EstadoIncidencia;
      creada_en: string;
    }>
  ).map((i) => ({ usuarioId: i.usuario_id, gravedad: i.gravedad, estado: i.estado, creadaEn: new Date(i.creada_en) }));
  const estadoFinal = estadoTrasDevolver(incidencias);
  const cobro = viajeSinCobro({ usuarioId: prestamo.usuarioId, inicio: new Date(prestamo.inicio) }, incidencias, now)
    ? SIN_COBRO
    : cobrarPrestamo({
        tipo,
        inicio: new Date(prestamo.inicio),
        fin: now,
        // Todavía no hay tabla de bonos (llega con US-14): ningún préstamo tiene bono vigente.
        bonos: [],
        pagadoHoyCent: pagadoEnDia(cobrosDelUsuario(db, prestamo.usuarioId), now),
      });

  // E2 R10: el préstamo se cierra y el vehículo vuelve a la estación de destino (R11: batería rebajada), DISPONIBLE
  // o AVERIADO si tiene una GRAVE sin resolver (E4 R5). El cobro es el de E3 o 0 si el titular reportó una GRAVE (E4 R7).
  db.transaction(() => {
    db.prepare(
      `UPDATE prestamo SET estado = 'FINALIZADO', fin = ?, estacion_destino_id = ?, minutos = ?, excedido = ?,
         importe_cent = ?, recargo_cent = ?, bono_aplicado = ?
       WHERE id = ?`,
    ).run(fin, estacionId, minutos, excedido ? 1 : 0, cobro.importeCent, cobro.recargoCent, cobro.bonoAplicado, prestamo.id);
    db.prepare('UPDATE vehiculo SET estado = ?, estacion_id = ?, zona_id = NULL, bateria = ? WHERE id = ?').run(
      estadoFinal,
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
