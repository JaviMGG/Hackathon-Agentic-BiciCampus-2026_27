// Tarifas puras (E3: tarifa estándar, R1, R3 y R4). Importes en céntimos enteros; nunca coma flotante.
// Sin reloj: la duración y lo ya pagado hoy llegan como parámetros.
import type { TipoBono } from './bonos.js';

export type TipoVehiculo = 'BICI' | 'PATINETE';

export interface EntradaTarifa {
  tipo: TipoVehiculo;
  /** Minutos facturables, ya redondeados hacia arriba (ver `minutosFacturables`). */
  minutos: number;
  /** Bono vigente al inicio del préstamo (E3 R2), o null. */
  bono?: TipoBono | null;
  /** Lo ya cobrado en tarifas ese día natural (E3 R3). */
  pagadoHoyCent?: number;
}

/** E3 R3: tope diario de 6,00 € en tarifas. */
export const TOPE_DIARIO_CENT = 600;
/** E3 R4: recargo por exceso de 5,00 €. No cuenta para el tope. */
export const RECARGO_EXCESO_CENT = 500;
/** E2 R12: un préstamo que supera las 4 h es excedido. */
const UMBRAL_EXCESO_MS = 4 * 60 * 60 * 1000;

/** Duración real en minutos, redondeada hacia arriba (E2 R10 y E3). 30 min 01 s → 31. */
export function minutosFacturables(duracionMs: number): number {
  return Math.ceil(duracionMs / 60_000);
}

export function esExcedido(duracionMs: number): boolean {
  return duracionMs > UMBRAL_EXCESO_MS;
}

/** Tarifa antes del tope. BICI: 30 min gratis (60 con bono) y 0,50 € por bloque de 15 min. */
function tarifaSinTope(e: EntradaTarifa): number {
  if (e.tipo === 'BICI') {
    const gratis = e.bono ? 60 : 30;
    const extra = Math.max(0, e.minutos - gratis);
    return Math.ceil(extra / 15) * 50;
  }
  // PATINETE: 0,50 € de desbloqueo + 0,15 € por minuto.
  const base = 50 + 15 * e.minutos;
  // BONO_PLUS: 50 % de descuento, redondeo al céntimo con .5 hacia arriba.
  if (e.bono === 'PLUS') return Math.floor((base + 1) / 2);
  return base;
}

/** Importe del viaje tras bono y tope diario (sin recargo). */
export function calcularImporte(e: EntradaTarifa): { importeCent: number } {
  const disponible = Math.max(0, TOPE_DIARIO_CENT - (e.pagadoHoyCent ?? 0));
  return { importeCent: Math.min(tarifaSinTope(e), disponible) };
}

/** Importe + recargo por exceso (E3 R4). El total es lo que se registra en el préstamo. */
export function calcularTotal(e: EntradaTarifa & { excedido: boolean }): {
  importeCent: number;
  recargoCent: number;
  totalCent: number;
} {
  const { importeCent } = calcularImporte(e);
  const recargoCent = e.excedido ? RECARGO_EXCESO_CENT : 0;
  return { importeCent, recargoCent, totalCent: importeCent + recargoCent };
}
