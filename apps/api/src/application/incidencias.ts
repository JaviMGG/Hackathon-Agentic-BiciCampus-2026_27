// Caso de uso: reportar una incidencia (US-17). Lee el estado, llama al dominio y guarda.
import { randomUUID } from 'node:crypto';
import type { TipoVehiculo } from '../domain/estaciones.js';
import {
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

  const vehiculo = db.prepare('SELECT id, tipo FROM vehiculo WHERE id = ?').get(vehiculoId) as
    | { id: string; tipo: TipoVehiculo }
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

  // E4 R6: una incidencia LEVE no cambia el estado del vehículo; solo se guarda la incidencia.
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

  return { ok: true, incidencia };
}
