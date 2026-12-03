// Devolución libre de un patinete en una zona (CR1 C2–C4, C6). Puro: el préstamo, la zona, los recuentos y la hora
// llegan como parámetros. El cobro (C5) está en cobro.ts (`cobrarPrestamo` con `devolucionLibre`).
import type { TipoVehiculo } from './tarifas.js';

export type ErrorDevolucionLibre =
  | 'NO_ES_TITULAR'
  | 'DEVOLUCION_LIBRE_NO_PERMITIDA'
  | 'NO_ENCONTRADO'
  | 'ZONA_PROHIBIDA'
  | 'DEVOLUCION_LIBRE_BLOQUEADA';

export interface DatosDevolucionLibre {
  prestamo: { usuarioId: string };
  usuarioId: string;
  vehiculoTipo: TipoVehiculo;
  /** null si la zona no existe. */
  zona: { tipo: 'LIBRE' | 'PROHIBIDA' } | null;
  /** Devoluciones libres del usuario en los últimos 7 días (ver `devolucionesLibresRecientes`). */
  libresRecientes: number;
}

const DIA_MS = 24 * 60 * 60 * 1000;
/** CR1 C6: ventana de 7 días hacia atrás desde la devolución. */
const VENTANA_LIBRES_MS = 7 * DIA_MS;
/** CR1 C6: como máximo 3 devoluciones libres en esa ventana; la cuarta se rechaza. */
export const MAX_DEVOLUCIONES_LIBRES = 3;

/**
 * Primer error en el orden de validación de CR1 (NO_ES_TITULAR → DEVOLUCION_LIBRE_NO_PERMITIDA → zona inexistente
 * → ZONA_PROHIBIDA → DEVOLUCION_LIBRE_BLOQUEADA) o null si se puede devolver. La zona inexistente no tiene código
 * en CR1: es el 404 genérico de ADR-009.
 */
export function validarDevolucionLibre({
  prestamo,
  usuarioId,
  vehiculoTipo,
  zona,
  libresRecientes,
}: DatosDevolucionLibre): ErrorDevolucionLibre | null {
  if (prestamo.usuarioId !== usuarioId) return 'NO_ES_TITULAR';
  if (vehiculoTipo !== 'PATINETE') return 'DEVOLUCION_LIBRE_NO_PERMITIDA';
  if (!zona) return 'NO_ENCONTRADO';
  if (zona.tipo === 'PROHIBIDA') return 'ZONA_PROHIBIDA';
  if (libresRecientes >= MAX_DEVOLUCIONES_LIBRES) return 'DEVOLUCION_LIBRE_BLOQUEADA';
  return null;
}

/** CR1 C6: cuántas devoluciones libres (por su `fin`) caen en los 7 días anteriores a `now` (fin > now − 7 días). */
export function devolucionesLibresRecientes(fines: Date[], now: Date): number {
  const desde = now.getTime() - VENTANA_LIBRES_MS;
  return fines.filter((f) => f.getTime() > desde && f.getTime() <= now.getTime()).length;
}
