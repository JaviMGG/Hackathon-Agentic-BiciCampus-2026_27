// Caso de uso: devolver un vehículo en una estación (US-7). Lee el estado, llama al dominio y guarda en una transacción.
import { bateriaTrasDevolver, cerrarPrestamo, validarDevolucion, type ErrorDevolucion } from '../domain/devolucion.js';
import type { Db } from '../infra/db.js';

export interface PrestamoDevuelto {
  id: string;
  estado: 'FINALIZADO';
  minutos: number;
  excedido: boolean;
  estacionDestinoId: string;
  inicio: string;
  fin: string;
}

export type ResultadoDevolucion =
  | { ok: true; prestamo: PrestamoDevuelto }
  | { ok: false; code: ErrorDevolucion | 'NO_ENCONTRADO' | 'PETICION_INVALIDA' };

interface FilaPrestamo {
  id: string;
  usuarioId: string;
  vehiculoId: string;
  inicio: string;
  estado: string;
}

export function devolverVehiculo(
  db: Db,
  prestamoId: string,
  usuarioId: string,
  estacionId: string,
  now: Date,
): ResultadoDevolucion {
  const usuario = db.prepare('SELECT id FROM usuario WHERE id = ?').get(usuarioId);
  if (!usuario) return { ok: false, code: 'PETICION_INVALIDA' };

  const prestamo = db
    .prepare('SELECT id, usuario_id AS usuarioId, vehiculo_id AS vehiculoId, inicio, estado FROM prestamo WHERE id = ?')
    .get(prestamoId) as FilaPrestamo | undefined;
  if (!prestamo) return { ok: false, code: 'NO_ENCONTRADO' };
  // ADR-011 (US-7 CA20): para su titular, un préstamo ya cerrado es «no hay préstamo en curso con ese id» → 404;
  // a cualquier otro le sigue contestando R7, primera regla de la tabla. Sin esta guarda se volvería a cerrar.
  if (prestamo.usuarioId === usuarioId && prestamo.estado !== 'EN_CURSO') return { ok: false, code: 'NO_ENCONTRADO' };

  const estacion = db.prepare('SELECT capacidad, activa FROM estacion WHERE id = ?').get(estacionId) as
    | { capacidad: number; activa: number }
    | undefined;
  const { n: ocupados } = db.prepare('SELECT COUNT(*) AS n FROM vehiculo WHERE estacion_id = ?').get(estacionId) as {
    n: number;
  };

  const error = validarDevolucion({
    prestamo,
    usuarioId,
    estacion: estacion ? { capacidad: estacion.capacidad, activa: estacion.activa === 1 } : null,
    ocupados,
  });
  if (error) return { ok: false, code: error };

  const { bateria } = db.prepare('SELECT bateria FROM vehiculo WHERE id = ?').get(prestamo.vehiculoId) as {
    bateria: number | null;
  };
  const { minutos, excedido } = cerrarPrestamo({ inicio: new Date(prestamo.inicio), now });
  const fin = now.toISOString();

  // E2 R10: el préstamo se cierra y el vehículo vuelve DISPONIBLE a la estación de destino (R11: batería rebajada).
  db.transaction(() => {
    db.prepare(
      `UPDATE prestamo SET estado = 'FINALIZADO', fin = ?, estacion_destino_id = ?, minutos = ?, excedido = ?
       WHERE id = ?`,
    ).run(fin, estacionId, minutos, excedido ? 1 : 0, prestamo.id);
    db.prepare("UPDATE vehiculo SET estado = 'DISPONIBLE', estacion_id = ?, zona_id = NULL, bateria = ? WHERE id = ?").run(
      estacionId,
      bateriaTrasDevolver(bateria, minutos),
      prestamo.vehiculoId,
    );
  })();

  return {
    ok: true,
    prestamo: { id: prestamo.id, estado: 'FINALIZADO', minutos, excedido, estacionDestinoId: estacionId, inicio: prestamo.inicio, fin },
  };
}
