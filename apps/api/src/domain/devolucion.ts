// Devolver un vehículo en una estación (E2 R7–R12). Puro: el préstamo, la estación y la hora llegan como parámetros.
// Devolver no tiene R1: cualquier préstamo se puede devolver a cualquier hora (E2).
import { esExcedido, minutosFacturables } from './tarifas.js';

export type ErrorDevolucion = 'NO_ES_TITULAR' | 'ESTACION_NO_OPERATIVA' | 'ESTACION_LLENA';

export interface DatosDevolucion {
  prestamo: { usuarioId: string };
  usuarioId: string;
  /** null si la estación no existe. */
  estacion: { capacidad: number; activa: boolean } | null;
  /** Docks ocupados: vehículos con `estacion_id` igual a la estación (E1 R2). El devuelto va EN_USO sin estación. */
  ocupados: number;
}

/** Primer error de la tabla de E2 (R7, R8, R9) o null si se puede devolver. */
export function validarDevolucion({ prestamo, usuarioId, estacion, ocupados }: DatosDevolucion): ErrorDevolucion | null {
  if (prestamo.usuarioId !== usuarioId) return 'NO_ES_TITULAR';
  if (!estacion || !estacion.activa) return 'ESTACION_NO_OPERATIVA';
  if (ocupados >= estacion.capacidad) return 'ESTACION_LLENA';
  return null;
}

/** E2 R10 y R12: minutos redondeados hacia arriba; exceso con la duración real (4 h 00 min justas no lo es). */
export function cerrarPrestamo({ inicio, now }: { inicio: Date; now: Date }): { minutos: number; excedido: boolean } {
  const duracionMs = now.getTime() - inicio.getTime();
  return { minutos: minutosFacturables(duracionMs), excedido: esExcedido(duracionMs) };
}

/** E2 R11: un patinete pierde ⌊minutos / 3⌋ puntos, con mínimo 0. Una bici (batería null) no cambia. */
export function bateriaTrasDevolver(bateria: number | null, minutos: number): number | null {
  if (bateria === null) return null;
  return Math.max(0, bateria - Math.floor(minutos / 3));
}
