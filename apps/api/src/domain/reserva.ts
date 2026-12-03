// Reglas puras de reserva (E2 R1–R6; CR1 C4). La hora llega siempre como parámetro: nada de Date.now().
import { BATERIA_MINIMA, dentroDeHorario, type ErrorDesbloqueo } from './desbloqueo.js';
import type { EstadoVehiculo, TipoVehiculo } from './estaciones.js';

export const DURACION_RESERVA_MS = 10 * 60 * 1000;

/** Mismos códigos que el desbloqueo salvo R6: reservar aplica la tabla de E2 R1–R5. */
export type ErrorReserva = Exclude<ErrorDesbloqueo, 'RESERVA_CADUCADA'>;

export interface VehiculoReservable {
  id: string;
  tipo: TipoVehiculo;
  estado: EstadoVehiculo;
  bateria: number | null;
}

export interface DatosReserva {
  vehiculo: VehiculoReservable;
  /** E2 R3: bloqueo por excesos vigente en `now` (E3 R5), ya calculado por la aplicación. */
  bloqueado: boolean;
  /** E2 R4: el usuario ya tiene un préstamo EN_CURSO o una reserva ACTIVA sin caducar. */
  prestamoActivo: boolean;
  now: Date;
}

/**
 * Primer error de la tabla de E2 (R1, R2, R3, R4, R5) o null si se puede reservar.
 * R2: solo DISPONIBLE. RESERVADO también falla si la reserva es del mismo usuario (CA16):
 * «el mismo usuario» de R2 solo cuenta para desbloquear (US-5), y R2 va antes que R4.
 */
export function validarReserva({ vehiculo, bloqueado, prestamoActivo, now }: DatosReserva): ErrorReserva | null {
  if (!dentroDeHorario(now)) return 'FUERA_DE_SERVICIO';
  if (vehiculo.estado !== 'DISPONIBLE') return 'VEHICULO_NO_DISPONIBLE';
  if (bloqueado) return 'USUARIO_BLOQUEADO';
  if (prestamoActivo) return 'PRESTAMO_ACTIVO';
  if (vehiculo.tipo === 'PATINETE' && (vehiculo.bateria ?? 0) < BATERIA_MINIMA) return 'BATERIA_INSUFICIENTE';
  return null;
}

/** Momento en que caduca una reserva creada en `creadaEn` (E2 R6: 10 minutos). */
export function expiraReserva(creadaEn: Date): Date {
  return new Date(creadaEn.getTime() + DURACION_RESERVA_MS);
}

/** Una reserva caduca cuando `now` es igual o posterior a su `expiraEn`. */
export function reservaCaducada(expiraEn: Date, now: Date): boolean {
  return now.getTime() >= expiraEn.getTime();
}
