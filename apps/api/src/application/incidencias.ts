// Casos de uso de incidencias: reportar (US-17), consultar la cola (US-19) y cambiar de estado (US-20). Leen el estado,
// llaman al dominio y guardan.
import { randomUUID } from 'node:crypto';
import type { TipoVehiculo } from '../domain/estaciones.js';
import {
  gravedadDe,
  normalizarDescripcion,
  ordenarCola,
  puedeAtenderIncidencias,
  validarReporte,
  validarTransicion,
  type ErrorReporte,
  type EstadoIncidencia,
  type Gravedad,
  type Incidencia,
  type Rol,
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

interface FilaIncidencia {
  id: string;
  vehiculo_id: string;
  usuario_id: string;
  tipo: TipoIncidencia;
  gravedad: Gravedad;
  descripcion: string;
  estado: EstadoIncidencia;
  creada_en: string;
  resuelta_en: string | null;
}

const COLUMNAS_INCIDENCIA = 'id, vehiculo_id, usuario_id, tipo, gravedad, descripcion, estado, creada_en, resuelta_en';

function aIncidencia(f: FilaIncidencia): Incidencia {
  return {
    id: f.id,
    vehiculoId: f.vehiculo_id,
    usuarioId: f.usuario_id,
    tipo: f.tipo,
    gravedad: f.gravedad,
    descripcion: f.descripcion,
    estado: f.estado,
    creadaEn: f.creada_en,
    resueltaEn: f.resuelta_en,
  };
}

/** Rol del usuario, o null si no existe (E0: los roles salen de la tabla usuario). */
function rolDe(db: Db, usuarioId: string): Rol | null {
  const fila = db.prepare('SELECT rol FROM usuario WHERE id = ?').get(usuarioId) as { rol: Rol } | undefined;
  return fila?.rol ?? null;
}

export type ResultadoCola =
  | { ok: true; incidencias: Incidencia[] }
  | { ok: false; code: 'ROL_NO_AUTORIZADO' | 'PETICION_INVALIDA' };

/** US-19: la cola del OPERARIO (E4 R8), filtrada por estado si llega y ordenada por gravedad y antigüedad (R10). */
export function consultarCola(db: Db, usuarioId: string, estado: EstadoIncidencia | undefined): ResultadoCola {
  const rol = rolDe(db, usuarioId);
  if (!rol) return { ok: false, code: 'PETICION_INVALIDA' };
  if (!puedeAtenderIncidencias(rol)) return { ok: false, code: 'ROL_NO_AUTORIZADO' };

  const filas = (
    estado
      ? db.prepare(`SELECT ${COLUMNAS_INCIDENCIA} FROM incidencia WHERE estado = ?`).all(estado)
      : db.prepare(`SELECT ${COLUMNAS_INCIDENCIA} FROM incidencia`).all()
  ) as FilaIncidencia[];
  return { ok: true, incidencias: ordenarCola(filas.map(aIncidencia)) };
}

export type ResultadoCambioEstado =
  | { ok: true; incidencia: Incidencia }
  | { ok: false; code: 'ROL_NO_AUTORIZADO' | 'TRANSICION_INVALIDA' | 'NO_ENCONTRADO' | 'PETICION_INVALIDA' };

/** US-20: el OPERARIO avanza el estado de una incidencia. Primero el rol (R8) y después la transición (R9). */
export function cambiarEstadoIncidencia(
  db: Db,
  incidenciaId: string,
  usuarioId: string,
  nuevo: EstadoIncidencia,
): ResultadoCambioEstado {
  const rol = rolDe(db, usuarioId);
  if (!rol) return { ok: false, code: 'PETICION_INVALIDA' };
  if (!puedeAtenderIncidencias(rol)) return { ok: false, code: 'ROL_NO_AUTORIZADO' };

  const fila = db.prepare(`SELECT ${COLUMNAS_INCIDENCIA} FROM incidencia WHERE id = ?`).get(incidenciaId) as
    | FilaIncidencia
    | undefined;
  if (!fila) return { ok: false, code: 'NO_ENCONTRADO' };

  const error = validarTransicion(fila.estado, nuevo);
  if (error) return { ok: false, code: error };

  // Pasar a EN_REPARACION no toca el vehículo. Los efectos de RESUELTA (resueltaEn, vehículo, batería) son de US-21.
  db.prepare('UPDATE incidencia SET estado = ? WHERE id = ?').run(nuevo, incidenciaId);
  return { ok: true, incidencia: { ...aIncidencia(fila), estado: nuevo } };
}
