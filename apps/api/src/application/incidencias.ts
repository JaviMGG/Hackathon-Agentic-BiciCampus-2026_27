// Caso de uso: reportar una incidencia (US-17) y aplicar el efecto de una GRAVE (US-18). Lee el estado, llama al dominio
// y guarda en una transacción.
import { randomUUID } from 'node:crypto';
import type { EstadoVehiculo, TipoVehiculo } from '../domain/estaciones.js';
import {
  efectoDeReporte,
  gravedadDe,
  normalizarDescripcion,
  validarReporte,
  type ErrorReporte,
  type EstadoIncidencia,
  type Incidencia,
  type TipoIncidencia,
} from '../domain/incidencias.js';
import type { Db } from '../infra/db.js';

export interface DatosNuevaIncidencia {
  usuarioId: string;
  tipo: TipoIncidencia;
  /** Sin descripción (o no textual) es DESCRIPCION_INVALIDA (E4 R1). */
  descripcion?: string;
}

export type ResultadoReporte =
  | { ok: true; incidencia: Incidencia }
  | { ok: false; code: ErrorReporte | 'NO_ENCONTRADO' | 'PETICION_INVALIDA' };

export function reportarIncidencia(db: Db, vehiculoId: string, datos: DatosNuevaIncidencia, now: Date): ResultadoReporte {
  const usuario = db.prepare('SELECT id FROM usuario WHERE id = ?').get(datos.usuarioId);
  if (!usuario) return { ok: false, code: 'PETICION_INVALIDA' };

  const vehiculo = db.prepare('SELECT id, tipo, estado FROM vehiculo WHERE id = ?').get(vehiculoId) as
    | { id: string; tipo: TipoVehiculo; estado: EstadoVehiculo }
    | undefined;
  if (!vehiculo) return { ok: false, code: 'NO_ENCONTRADO' };

  const previasDelUsuario = (
    db.prepare('SELECT vehiculo_id, tipo, estado, creada_en FROM incidencia WHERE usuario_id = ?').all(datos.usuarioId) as Array<{
      vehiculo_id: string;
      tipo: TipoIncidencia;
      estado: EstadoIncidencia;
      creada_en: string;
    }>
  ).map((f) => ({ vehiculoId: f.vehiculo_id, tipo: f.tipo, estado: f.estado, creadaEn: new Date(f.creada_en) }));

  const error = validarReporte({ tipo: datos.tipo, descripcion: datos.descripcion, vehiculo, previasDelUsuario, now });
  if (error) return { ok: false, code: error };

  const incidencia: Incidencia = {
    id: randomUUID(),
    vehiculoId,
    usuarioId: datos.usuarioId,
    tipo: datos.tipo,
    gravedad: gravedadDe(datos.tipo),
    // validarReporte ya ha comprobado que la descripción existe (E4 R1).
    descripcion: normalizarDescripcion(datos.descripcion ?? ''),
    estado: 'ABIERTA',
    creadaEn: now.toISOString(),
    resueltaEn: null,
  };

  // E4 R5 y R6: la LEVE solo se guarda; la GRAVE además avería el vehículo y anula su reserva, todo en una transacción.
  const efecto = efectoDeReporte(incidencia.gravedad, vehiculo.estado);
  db.transaction(() => {
    db.prepare(
      `INSERT INTO incidencia (id, vehiculo_id, usuario_id, tipo, gravedad, descripcion, estado, creada_en, resuelta_en)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
    ).run(
      incidencia.id,
      incidencia.vehiculoId,
      incidencia.usuarioId,
      incidencia.tipo,
      incidencia.gravedad,
      incidencia.descripcion,
      incidencia.estado,
      incidencia.creadaEn,
    );
    if (efecto.vehiculoEstado) db.prepare('UPDATE vehiculo SET estado = ? WHERE id = ?').run(efecto.vehiculoEstado, vehiculoId);
    // E4 R5 «la reserva se anula»: ANULADA no está en el enum de reserva de E2 (ACTIVA, CONSUMIDA, CADUCADA) y
    // reserva.estado no tiene CHECK a propósito (US-6). Pendiente de que el equipo lo recoja en E2 o en docs/decisiones.md.
    if (efecto.anularReserva) {
      db.prepare("UPDATE reserva SET estado = 'ANULADA' WHERE vehiculo_id = ? AND estado = 'ACTIVA'").run(vehiculoId);
    }
  })();

  return { ok: true, incidencia };
}
