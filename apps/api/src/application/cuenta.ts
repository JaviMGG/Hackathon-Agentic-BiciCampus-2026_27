// Caso de uso: consultar «Mi cuenta» (US-15, E3 R8–R9). Solo lectura: lee préstamos y delega las reglas en el dominio.
import { esTitular } from '../domain/bonos.js';
import { pagadoEnDia, type CobroRegistrado } from '../domain/cobro.js';
import type { Db } from '../infra/db.js';
import { bloqueoDeUsuario } from './bloqueo.js';

export interface Cuenta {
  /** E3 R9: el bloqueo activo y su fecha de fin (ISO UTC), o null si no hay bloqueo. */
  bloqueo: { hasta: string } | null;
  /** E3 R9: lo pagado hoy en tarifas (importe sin recargo, lo que cuenta para el tope de E3 R3), en céntimos. */
  pagadoHoyCent: number;
}

export type ResultadoCuenta =
  | { ok: true; cuenta: Cuenta }
  | { ok: false; code: 'NO_ES_TITULAR' | 'NO_ENCONTRADO' | 'PETICION_INVALIDA' };

/** `titularId` es el usuario de la ruta y `solicitanteId` quien consulta (`usuarioId` de la query, sin login: E0). */
export function consultarCuenta(db: Db, titularId: string, solicitanteId: string, now: Date): ResultadoCuenta {
  const existe = db.prepare('SELECT 1 FROM usuario WHERE id = ?');
  if (!existe.get(titularId)) return { ok: false, code: 'NO_ENCONTRADO' };
  // Mismo criterio que US-6 y US-14: un usuarioId que no existe es una petición inválida.
  if (!existe.get(solicitanteId)) return { ok: false, code: 'PETICION_INVALIDA' };
  if (!esTitular(solicitanteId, titularId)) return { ok: false, code: 'NO_ES_TITULAR' };

  const hasta = bloqueoDeUsuario(db, titularId, now);

  const cobros = (
    db
      .prepare(
        "SELECT fin, importe_cent AS importeCent FROM prestamo WHERE usuario_id = ? AND estado = 'FINALIZADO' AND fin IS NOT NULL AND importe_cent IS NOT NULL",
      )
      .all(titularId) as Array<{ fin: string; importeCent: number }>
  ).map((c): CobroRegistrado => ({ fin: new Date(c.fin), importeCent: c.importeCent }));

  return {
    ok: true,
    cuenta: { bloqueo: hasta ? { hasta: hasta.toISOString() } : null, pagadoHoyCent: pagadoEnDia(cobros, now) },
  };
}
