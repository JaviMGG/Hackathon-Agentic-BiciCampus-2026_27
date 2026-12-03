// Caso de uso: ejecutar el mantenimiento (US-8). Caduca reservas (E2 R6) y marca préstamos excedidos (E2 R12).
import { prestamoExcedido } from '../domain/mantenimiento.js';
import { reservaCaducada } from '../domain/reserva.js';
import type { Db } from '../infra/db.js';

export interface ResultadoMantenimiento {
  reservasCaducadas: number;
  prestamosExcedidos: number;
}

/**
 * Idempotente: solo mira reservas ACTIVA y préstamos EN_CURSO sin marcar, y cada UPDATE repite esa condición.
 * Los contadores salen de las filas que han cambiado de verdad, así que una segunda ejecución devuelve 0 y 0.
 */
export function ejecutarMantenimiento(db: Db, now: Date): ResultadoMantenimiento {
  return db.transaction((): ResultadoMantenimiento => {
    const reservas = db
      .prepare("SELECT id, vehiculo_id AS vehiculoId, expira_en AS expiraEn FROM reserva WHERE estado = 'ACTIVA'")
      .all() as Array<{ id: string; vehiculoId: string; expiraEn: string }>;
    const caducar = db.prepare("UPDATE reserva SET estado = 'CADUCADA' WHERE id = ? AND estado = 'ACTIVA'");
    // Solo se libera el vehículo si seguía RESERVADO: no se pisa un estado posterior (en uso, averiado…).
    const liberar = db.prepare("UPDATE vehiculo SET estado = 'DISPONIBLE' WHERE id = ? AND estado = 'RESERVADO'");

    let reservasCaducadas = 0;
    for (const r of reservas) {
      if (!reservaCaducada(new Date(r.expiraEn), now)) continue;
      reservasCaducadas += caducar.run(r.id).changes;
      liberar.run(r.vehiculoId);
    }

    const prestamos = db
      .prepare("SELECT id, inicio FROM prestamo WHERE estado = 'EN_CURSO' AND excedido = 0 AND inicio IS NOT NULL")
      .all() as Array<{ id: string; inicio: string }>;
    // El préstamo sigue EN_CURSO: el exceso queda registrado sin cerrarlo (E2 R12).
    const marcar = db.prepare('UPDATE prestamo SET excedido = 1 WHERE id = ? AND excedido = 0');

    let prestamosExcedidos = 0;
    for (const p of prestamos) {
      if (prestamoExcedido(new Date(p.inicio), now)) prestamosExcedidos += marcar.run(p.id).changes;
    }

    return { reservasCaducadas, prestamosExcedidos };
  })();
}
