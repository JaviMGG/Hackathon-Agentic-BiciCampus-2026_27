// Caso de uso: reservar un vehículo (US-4). Lee el estado, llama al dominio y guarda, todo en una transacción.
import { randomUUID } from 'node:crypto';
import { bloqueoDeUsuario } from './bloqueo.js';
import { expiraReserva, validarReserva, type ErrorReserva, type VehiculoReservable } from '../domain/reserva.js';
import type { Db } from '../infra/db.js';

export interface ReservaCreada {
  id: string;
  vehiculoId: string;
  usuarioId: string;
  creadaEn: string;
  expiraEn: string;
  estado: 'ACTIVA';
}

export type ResultadoReserva =
  | { ok: true; reserva: ReservaCreada }
  | { ok: false; code: ErrorReserva | 'NO_ENCONTRADO' | 'PETICION_INVALIDA' };

/**
 * Lectura, validación y escritura en la misma transacción: dos reservas del mismo vehículo no pueden
 * ganar las dos (design.md, decisión 5). Fechas en ISO 8601 UTC, como el resto de E2.
 */
export function reservarVehiculo(db: Db, vehiculoId: string, usuarioId: string, now: Date): ResultadoReserva {
  return db.transaction((): ResultadoReserva => {
    // ADR-009: el usuario va en el cuerpo, así que si no existe la petición es inválida (no un 404).
    const usuario = db.prepare('SELECT id FROM usuario WHERE id = ?').get(usuarioId);
    if (!usuario) return { ok: false, code: 'PETICION_INVALIDA' };

    const vehiculo = db.prepare('SELECT id, tipo, estado, bateria FROM vehiculo WHERE id = ?').get(vehiculoId) as
      | VehiculoReservable
      | undefined;
    if (!vehiculo) return { ok: false, code: 'NO_ENCONTRADO' };

    // E2 R3 con E3 R5: bloqueoActivo sobre el fin de los préstamos excedidos del usuario, como en US-6.
    const bloqueado = bloqueoDeUsuario(db, usuarioId, now) !== null;

    // E2 R4: un préstamo EN_CURSO o una reserva ACTIVA que aún no ha caducado (E2 R6). Misma consulta que US-6.
    const prestamoActivo = Boolean(
      db
        .prepare(
          `SELECT 1 FROM prestamo WHERE usuario_id = ? AND estado = 'EN_CURSO'
           UNION ALL
           SELECT 1 FROM reserva WHERE usuario_id = ? AND estado = 'ACTIVA' AND expira_en > ?
           LIMIT 1`,
        )
        .get(usuarioId, usuarioId, now.toISOString()),
    );

    const error = validarReserva({ vehiculo, bloqueado, prestamoActivo, now });
    if (error) return { ok: false, code: error };

    const reserva: ReservaCreada = {
      id: randomUUID(),
      vehiculoId,
      usuarioId,
      creadaEn: now.toISOString(),
      expiraEn: expiraReserva(now).toISOString(),
      estado: 'ACTIVA',
    };

    db.prepare(
      `INSERT INTO reserva (id, vehiculo_id, usuario_id, creada_en, expira_en, estado)
       VALUES (?, ?, ?, ?, ?, 'ACTIVA')`,
    ).run(reserva.id, vehiculoId, usuarioId, reserva.creadaEn, reserva.expiraEn);
    // Un vehículo reservado sigue ocupando su dock (E1 R2): no se toca estacion_id.
    db.prepare("UPDATE vehiculo SET estado = 'RESERVADO' WHERE id = ?").run(vehiculoId);

    return { ok: true, reserva };
  })();
}
