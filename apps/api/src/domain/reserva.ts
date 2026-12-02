// Reglas puras de reserva (E2 R6). La hora llega siempre como parámetro: nada de Date.now().

export const DURACION_RESERVA_MS = 10 * 60 * 1000;

/** Momento en que caduca una reserva creada en `creadaEn` (E2 R6: 10 minutos). */
export function expiraReserva(creadaEn: Date): Date {
  return new Date(creadaEn.getTime() + DURACION_RESERVA_MS);
}

/** Una reserva caduca cuando `now` es igual o posterior a su `expiraEn`. */
export function reservaCaducada(expiraEn: Date, now: Date): boolean {
  return now.getTime() >= expiraEn.getTime();
}
