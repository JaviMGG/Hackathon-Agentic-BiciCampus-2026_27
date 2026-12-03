// Desbloquear un vehículo (E2 R1–R6; CR1 C4). Puro: el vehículo, la reserva, los excesos y la hora llegan como parámetros.
import { bloqueoActivo } from './penalizacion.js';
// reserva.ts también importa de aquí: solo se usan dentro de funciones, así que el ciclo es seguro.
import { reservaCaducada } from './reserva.js';
import type { EstadoVehiculo, TipoVehiculo } from './estaciones.js';

export type ErrorDesbloqueo =
  | 'FUERA_DE_SERVICIO'
  | 'VEHICULO_NO_DISPONIBLE'
  | 'USUARIO_BLOQUEADO'
  | 'PRESTAMO_ACTIVO'
  | 'BATERIA_INSUFICIENTE'
  | 'RESERVA_CADUCADA';

/**
 * Reserva relevante del usuario para el vehículo (US-5, design.md): la última del vehículo, si es suya y
 * está ACTIVA, o CADUCADA sin que otro préstamo o reserva haya usado el vehículo después.
 */
export interface ReservaPropia {
  estado: 'ACTIVA' | 'CADUCADA';
  expiraEn: Date;
}

export interface DatosDesbloqueo {
  vehiculo: { tipo: TipoVehiculo; estado: EstadoVehiculo; bateria: number | null };
  /** Fin de cada préstamo excedido del usuario (E3 R5). */
  excesos: Date[];
  /** E2 R4: el usuario ya tiene un préstamo EN_CURSO o una reserva ACTIVA de otro vehículo. */
  ocupado: boolean;
  /** US-5: reserva relevante del propio usuario para este vehículo; null si no la hay (caso de US-6). */
  reserva?: ReservaPropia | null;
  now: Date;
}

/** E2 R1: de 07:00 a 22:00, ambos incluidos, en hora de Europe/Madrid. */
const APERTURA_S = 7 * 3600;
const CIERRE_S = 22 * 3600;
/** E2 R5: batería mínima de un patinete (también para reservar, US-4). */
export const BATERIA_MINIMA = 20;

const horaMadrid = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** Segundos transcurridos desde las 00:00 de `instante` en Europe/Madrid. */
function segundosDelDiaMadrid(instante: Date): number {
  const partes = horaMadrid.formatToParts(instante);
  const valor = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value ?? 0);
  return valor('hour') * 3600 + valor('minute') * 60 + valor('second');
}

export function dentroDeHorario(now: Date): boolean {
  const s = segundosDelDiaMadrid(now);
  return s >= APERTURA_S && s <= CIERRE_S;
}

/**
 * Primer error de la tabla de E2 (R1, R2, R3, R4, R5, R6) o null si se puede desbloquear.
 * R2: DISPONIBLE, o RESERVADO con reserva ACTIVA del propio usuario (US-5). RESERVADO por otro → no disponible.
 * R6 (US-5): la reserva propia vence a los 10 minutos justos, la haya caducado o no el mantenimiento (US-8).
 */
export function validarDesbloqueo({ vehiculo, excesos, ocupado, reserva = null, now }: DatosDesbloqueo): ErrorDesbloqueo | null {
  if (!dentroDeHorario(now)) return 'FUERA_DE_SERVICIO';
  const reservadoPorMi = vehiculo.estado === 'RESERVADO' && reserva?.estado === 'ACTIVA';
  if (vehiculo.estado !== 'DISPONIBLE' && !reservadoPorMi) return 'VEHICULO_NO_DISPONIBLE';
  if (bloqueoActivo(excesos, now)) return 'USUARIO_BLOQUEADO';
  if (ocupado) return 'PRESTAMO_ACTIVO';
  if (vehiculo.tipo === 'PATINETE' && (vehiculo.bateria ?? 0) < BATERIA_MINIMA) return 'BATERIA_INSUFICIENTE';
  if (reserva && (reserva.estado === 'CADUCADA' || reservaCaducada(reserva.expiraEn, now))) return 'RESERVA_CADUCADA';
  return null;
}
