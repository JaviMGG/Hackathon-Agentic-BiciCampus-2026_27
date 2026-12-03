// Tareas del operario (CR2 W6–W7): cola ordenada y tomar una tarea. Funciones puras: sin BD ni reloj.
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
