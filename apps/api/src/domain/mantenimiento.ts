// Proceso de mantenimiento (E2 R6 y R12, ADR-008). Puro: la hora llega como parámetro.
// La caducidad de reservas ya vive en reserva.ts (reservaCaducada); aquí, el exceso de un préstamo en curso.
import { esExcedido } from './tarifas.js';

/** E2 R12: un préstamo en curso está excedido si su duración real supera las 4 h (4 h 00 min justas no). */
export function prestamoExcedido(inicio: Date, now: Date): boolean {
  return esExcedido(now.getTime() - inicio.getTime());
}
