// Tareas del operario (CR2 W6–W9): cola, tomar y completar. Funciones puras: sin BD ni reloj.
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

/** CR2 W7: solo el OPERARIO atiende las tareas (mismo criterio que la cola de incidencias, E4 R8). */
export function puedeAtenderTareas(rol: Rol): boolean {
  return rol === 'OPERARIO';
}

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
