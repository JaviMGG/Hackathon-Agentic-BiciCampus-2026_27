// Penalización por excesos (E3 R5). Puro: la lista de excesos y la hora llegan como parámetros.

const DIA_MS = 24 * 60 * 60 * 1000;
/** E3 R5: 2 préstamos excedido en 30 días. */
const VENTANA_MS = 30 * DIA_MS;
const EXCESOS_PARA_BLOQUEO = 2;
/** E3 R5: el bloqueo dura 7 días desde el segundo exceso. */
const DURACION_BLOQUEO_MS = 7 * DIA_MS;

/**
 * Fin del bloqueo que está activo en `now`, o null si el usuario no está bloqueado.
 * Cada disparo es el instante en que hay 2 excesos dentro de los 30 días anteriores (incluido él).
 */
export function bloqueoActivo(excesos: Date[], now: Date): Date | null {
  const t = excesos.map((d) => d.getTime()).sort((a, b) => a - b);
  const disparos = t.filter(
    (x) => t.filter((y) => y <= x && y > x - VENTANA_MS).length >= EXCESOS_PARA_BLOQUEO,
  );
  const finales = disparos
    .filter((x) => x <= now.getTime() && now.getTime() < x + DURACION_BLOQUEO_MS)
    .map((x) => x + DURACION_BLOQUEO_MS);
  return finales.length ? new Date(Math.max(...finales)) : null;
}
