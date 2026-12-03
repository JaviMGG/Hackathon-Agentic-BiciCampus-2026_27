// Recoger un vehículo fuera de estación (CR1 C7, E2 R8–R9). Puro: sin reloj ni base de datos.
import type { EstadoVehiculo } from './estaciones.js';

export type Rol = 'USUARIO' | 'OPERARIO' | 'GESTOR';
export type ErrorEstacionDestino = 'ESTACION_NO_OPERATIVA' | 'ESTACION_LLENA';

export interface DatosEstacionDestino {
  /** null si la estación no existe. */
  estacion: { capacidad: number; activa: boolean } | null;
  /** Docks ocupados: vehículos con `estacion_id` igual a la estación (E1 R2). */
  ocupados: number;
}

/** CR1 C7: solo el OPERARIO recoge vehículos. */
export function puedeRecoger(rol: Rol): boolean {
  return rol === 'OPERARIO';
}

/**
 * CR1 C7: solo se recoge un vehículo `FUERA_DE_ESTACION`. Uno `EN_USO`, `RESERVADO`, `AVERIADO` o ya
 * `DISPONIBLE` en una estación no cambia de estado (su préstamo, su reserva o su incidencia siguen su curso).
 */
export function esRecogible(estado: EstadoVehiculo): boolean {
  return estado === 'FUERA_DE_ESTACION';
}

/**
 * E2 R8 y R9 sobre la estación de destino, en el orden de la tabla: existe y está activa, y tiene un dock libre.
 * Misma forma que la validación de estación de la devolución (US-7).
 */
export function validarEstacionDestino({ estacion, ocupados }: DatosEstacionDestino): ErrorEstacionDestino | null {
  if (!estacion || !estacion.activa) return 'ESTACION_NO_OPERATIVA';
  if (ocupados >= estacion.capacidad) return 'ESTACION_LLENA';
  return null;
}
