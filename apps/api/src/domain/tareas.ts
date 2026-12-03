// Tareas del operario (CR2 W6–W9): cola ordenada, tomar y completar. Funciones puras: sin BD; la hora llega como `now`.
import type { Vehiculo } from './estaciones.js';
import type { Rol } from './incidencias.js';
import type { EstadoTarea, Prioridad, TipoTarea } from './rebalanceo.js';

/** Tarea tal y como la ve el operario (diccionario de datos de CR2). Fechas en ISO 8601 UTC. */
export interface TareaOperario {
  id: string;
  tipo: TipoTarea;
  estacionId: string | null;
  vehiculoId: string | null;
  cantidad: number | null;
  prioridad: Prioridad;
  estado: EstadoTarea;
  asignadaA: string | null;
  creadaEn: string;
  hechaEn: string | null;
}

/** Estados que forman la cola: las tareas abiertas (W5, W11). HECHA y CANCELADA no se listan. */
export const ESTADOS_EN_COLA: readonly EstadoTarea[] = ['PENDIENTE', 'ASIGNADA'];

const RANGO_PRIORIDAD: Record<Prioridad, number> = { ALTA: 0, MEDIA: 1, BAJA: 2 };

/** CR2 W6: ALTA, MEDIA, BAJA; a igual prioridad, la más antigua primero; el id deja el orden estable en los empates. */
export function ordenarCola<T extends Pick<TareaOperario, 'id' | 'prioridad' | 'creadaEn'>>(tareas: T[]): T[] {
  return [...tareas].sort(
    (a, b) =>
      RANGO_PRIORIDAD[a.prioridad] - RANGO_PRIORIDAD[b.prioridad] ||
      Date.parse(a.creadaEn) - Date.parse(b.creadaEn) ||
      (a.id < b.id ? -1 : a.id > b.id ? 1 : 0),
  );
}

/** CR2 W7: máximo de tareas ASIGNADA a la vez por operario. */
export const CUPO_TAREAS_ASIGNADAS = 3;

/** CR2 W7: solo el OPERARIO toma tareas. */
export function puedeTomarTareas(rol: Rol): boolean {
  return rol === 'OPERARIO';
}

/** ADR-015: solo el OPERARIO consulta la cola de tareas (mismo criterio que la cola de incidencias, E4 R8). */
export function puedeVerColaTareas(rol: Rol): boolean {
  return rol === 'OPERARIO';
}

export type ErrorToma = 'ROL_NO_AUTORIZADO' | 'NO_ENCONTRADO' | 'CUPO_OPERARIO';

export type ResultadoToma = { ok: true; tarea: TareaOperario } | { ok: false; code: ErrorToma };

/**
 * CR2 W7: PENDIENTE → ASIGNADA con asignadaA = el operario. Errores de la tabla en su orden: rol y después cupo
 * (`asignadasActuales` son las ASIGNADA de ese usuario). Solo se toma una tarea que existe y está PENDIENTE; la épica
 * no da código para lo contrario, así que es 404 NO_ENCONTRADO (ADR-009, proposal), después del rol como en US-11.
 */
export function tomarTarea(
  tarea: TareaOperario | null,
  usuario: { id: string; rol: Rol },
  asignadasActuales: number,
): ResultadoToma {
  if (!puedeTomarTareas(usuario.rol)) return { ok: false, code: 'ROL_NO_AUTORIZADO' };
  if (!tarea || tarea.estado !== 'PENDIENTE') return { ok: false, code: 'NO_ENCONTRADO' };
  if (asignadasActuales >= CUPO_TAREAS_ASIGNADAS) return { ok: false, code: 'CUPO_OPERARIO' };
  return { ok: true, tarea: { ...tarea, estado: 'ASIGNADA', asignadaA: usuario.id } };
}

/**
 * CR2 W8: se completa una tarea ASIGNADA, y solo la completa el operario que la tiene asignada. La épica no da código
 * para lo contrario (tarea inexistente, no ASIGNADA o ajena): es 404 NO_ENCONTRADO (ADR-009, proposal de US-28).
 */
export function esCompletablePor(tarea: TareaOperario | null, usuarioId: string): tarea is TareaOperario {
  return tarea !== null && tarea.estado === 'ASIGNADA' && tarea.asignadaA === usuarioId;
}

/** CR2 W8: la tarea pasa a HECHA con hechaEn = la hora del reloj inyectado (ADR-007). */
export function completarTarea(tarea: TareaOperario, now: Date): TareaOperario {
  return { ...tarea, estado: 'HECHA', hechaEn: now.toISOString() };
}

/** CR2 W8: completar RECARGAR pone la batería del patinete al 100 %. */
export const BATERIA_RECARGADA = 100;

/**
 * CR2 W8: REPONER trae los vehículos desde `origenId` a la estación de la tarea; RETIRAR los saca de la estación de
 * la tarea hacia `destinoId`. Sin la estación que pide su tipo, la petición está incompleta (null → 422, ADR-009).
 */
export function extremosMovimiento(
  tarea: Pick<TareaOperario, 'tipo' | 'estacionId'>,
  datos: { origenId?: string; destinoId?: string },
): { origenId: string; destinoId: string } | null {
  if (tarea.estacionId === null) return null;
  let extremos: { origenId: string; destinoId: string } | null = null;
  if (tarea.tipo === 'REPONER' && datos.origenId) extremos = { origenId: datos.origenId, destinoId: tarea.estacionId };
  if (tarea.tipo === 'RETIRAR' && datos.destinoId) extremos = { origenId: tarea.estacionId, destinoId: datos.destinoId };
  // Origen y destino iguales no es un movimiento: la petición es inválida (422), no un ESTACION_LLENA falso.
  if (extremos && extremos.origenId === extremos.destinoId) return null;
  return extremos;
}

export type ErrorMovimiento = 'VEHICULOS_INSUFICIENTES' | 'VEHICULO_NO_DISPONIBLE' | 'ESTACION_NO_OPERATIVA' | 'ESTACION_LLENA';

export interface DatosMovimiento {
  /** Ids de los vehículos que se mueven, sin repetir. */
  vehiculoIds: string[];
  /** Los vehículos pedidos que existen. */
  vehiculos: Array<Pick<Vehiculo, 'id' | 'estacionId' | 'estado'>>;
  origenId: string;
  /** Estación de destino, o null si no existe. */
  destino: { capacidad: number; activa: boolean } | null;
  /** Vehículos presentes en el destino (E1 R2: DISPONIBLE, RESERVADO y AVERIADO). */
  presentesDestino: number;
}

/**
 * CR2 W8–W9, en el orden de la tabla: al menos 1 vehículo (VEHICULOS_INSUFICIENTES); todos DISPONIBLE y en la
 * estación de origen (VEHICULO_NO_DISPONIBLE); docks libres para todos en el destino (ESTACION_LLENA, E2 R9:
 * presentes + n ≤ capacidad). Un destino inexistente o inactivo es E2 R8 (ESTACION_NO_OPERATIVA), que precede a R9,
 * igual que en la devolución (US-7) y la recogida (US-11).
 */
export function validarMovimiento(d: DatosMovimiento): ErrorMovimiento | null {
  if (d.vehiculoIds.length === 0) return 'VEHICULOS_INSUFICIENTES';
  const porId = new Map(d.vehiculos.map((v) => [v.id, v]));
  const enOrigen = d.vehiculoIds.every((id) => {
    const v = porId.get(id);
    return v !== undefined && v.estado === 'DISPONIBLE' && v.estacionId === d.origenId;
  });
  if (!enOrigen) return 'VEHICULO_NO_DISPONIBLE';
  if (!d.destino || !d.destino.activa) return 'ESTACION_NO_OPERATIVA';
  if (d.presentesDestino + d.vehiculoIds.length > d.destino.capacidad) return 'ESTACION_LLENA';
  return null;
}
