// Caso de uso: contratar un bono (US-14, E3 R6–R8). Lee los bonos del titular, llama al dominio y guarda.
import { randomUUID } from 'node:crypto';
import { contratarBono, esTitular, type Bono, type TipoBono } from '../domain/bonos.js';
import type { Db } from '../infra/db.js';

export interface BonoContratado {
  id: string;
  usuarioId: string;
  tipo: TipoBono;
  desde: string;
  hasta: string;
}

export type ResultadoContratarBono =
  | { ok: true; bono: BonoContratado }
  | { ok: false; code: 'FECHA_NO_PERMITIDA' | 'BONO_YA_ACTIVO' | 'NO_ES_TITULAR' | 'NO_ENCONTRADO' | 'PETICION_INVALIDA' };

/**
 * `titularId` es el usuario de la ruta (`/usuarios/:id/bonos`) y `solicitanteId` quien hace la petición
 * (`usuarioId` del cuerpo, sin login: E0). Orden de la tabla de E3: R6, R7 y R8.
 */
export function contratarBonoDeUsuario(
  db: Db,
  titularId: string,
  solicitanteId: string,
  peticion: { tipo: TipoBono; desde: string },
  now: Date,
): ResultadoContratarBono {
  const existe = db.prepare('SELECT 1 FROM usuario WHERE id = ?');
  if (!existe.get(titularId)) return { ok: false, code: 'NO_ENCONTRADO' };
  // Mismo criterio que US-6: un usuarioId que no existe es una petición inválida.
  if (!existe.get(solicitanteId)) return { ok: false, code: 'PETICION_INVALIDA' };

  return db.transaction((): ResultadoContratarBono => {
    const bonos = db.prepare('SELECT tipo, desde, hasta FROM bono WHERE usuario_id = ?').all(titularId) as Bono[];

    const resultado = contratarBono(bonos, peticion, now);
    if (!resultado.ok) return resultado;
    if (!esTitular(solicitanteId, titularId)) return { ok: false, code: 'NO_ES_TITULAR' };

    const bono: BonoContratado = { id: randomUUID(), usuarioId: titularId, ...resultado.bono };
    db.prepare('INSERT INTO bono (id, usuario_id, tipo, desde, hasta) VALUES (?, ?, ?, ?, ?)').run(
      bono.id,
      bono.usuarioId,
      bono.tipo,
      bono.desde,
      bono.hasta,
    );
    return { ok: true, bono };
  })();
}
