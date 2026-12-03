// Desbloquear un vehículo (E2 R1–R5; CR1 C4). Puro: el vehículo, los excesos y la hora llegan como parámetros.
import { bloqueoActivo } from './penalizacion.js';
import type { EstadoVehiculo, TipoVehiculo } from './estaciones.js';

export type ErrorDesbloqueo =
  | 'FUERA_DE_SERVICIO'
  | 'VEHICULO_NO_DISPONIBLE'
  | 'USUARIO_BLOQUEADO'
  | 'PRESTAMO_ACTIVO'
  | 'BATERIA_INSUFICIENTE';

export interface DatosDesbloqueo {
  vehiculo: { tipo: TipoVehiculo; estado: EstadoVehiculo; bateria: number | null };
  /** Fin de cada préstamo excedido del usuario (E3 R5). */
  excesos: Date[];
  /** E2 R4: el usuario ya tiene un préstamo EN_CURSO o una reserva ACTIVA. */
  ocupado: boolean;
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
 * Primer error de la tabla de E2 (R1, R2, R3, R4, R5) o null si se puede desbloquear.
 * R2 en esta historia: solo DISPONIBLE. Desbloquear la reserva propia (RESERVADO por el mismo usuario) es US-5.
 */
export function validarDesbloqueo({ vehiculo, excesos, ocupado, now }: DatosDesbloqueo): ErrorDesbloqueo | null {
  if (!dentroDeHorario(now)) return 'FUERA_DE_SERVICIO';
  if (vehiculo.estado !== 'DISPONIBLE') return 'VEHICULO_NO_DISPONIBLE';
  if (bloqueoActivo(excesos, now)) return 'USUARIO_BLOQUEADO';
  if (ocupado) return 'PRESTAMO_ACTIVO';
  if (vehiculo.tipo === 'PATINETE' && (vehiculo.bateria ?? 0) < BATERIA_MINIMA) return 'BATERIA_INSUFICIENTE';
  return null;
}
