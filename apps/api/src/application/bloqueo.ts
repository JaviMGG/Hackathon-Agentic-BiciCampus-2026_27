// Bloqueo por excesos (US-16, E3 R5). Lee los excesos del usuario y delega la regla en el dominio.
// Lo usan el desbloqueo (E2 R3) y «Mi cuenta» (US-15, bloqueo.hasta).
import { bloqueoActivo } from '../domain/penalizacion.js';
import type { Db } from '../infra/db.js';

/**
 * Instante de cada exceso del usuario: el `fin` de sus préstamos FINALIZADO marcados `excedido`.
 * Un préstamo marcado por mantenimiento y aún en curso no tiene `fin` y no cuenta hasta que se devuelve.
 */
export function excesosDeUsuario(db: Db, usuarioId: string): Date[] {
  const filas = db
    .prepare("SELECT fin FROM prestamo WHERE usuario_id = ? AND estado = 'FINALIZADO' AND excedido = 1 AND fin IS NOT NULL")
    .all(usuarioId) as Array<{ fin: string }>;
  return filas.map((f) => new Date(f.fin));
}

/** Fin del bloqueo vigente en `now` (segundo exceso + 7 días), o null si el usuario no está bloqueado. */
export function bloqueoDeUsuario(db: Db, usuarioId: string, now: Date): Date | null {
  return bloqueoActivo(excesosDeUsuario(db, usuarioId), now);
}
