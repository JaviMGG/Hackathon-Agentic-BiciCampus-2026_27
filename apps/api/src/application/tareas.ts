// Casos de uso de las tareas del operario (CR2): consultar la cola (US-26). Leen el estado, llaman al dominio y guardan.
import type { Rol } from '../domain/incidencias.js';
import type { EstadoTarea, Prioridad, TipoTarea } from '../domain/rebalanceo.js';
import { ESTADOS_EN_COLA, ordenarCola, puedeAtenderTareas, type TareaOperario } from '../domain/tareas.js';
import type { Db } from '../infra/db.js';

interface FilaTarea {
  id: string;
  tipo: TipoTarea;
  estacion_id: string | null;
  vehiculo_id: string | null;
  cantidad: number | null;
  prioridad: Prioridad;
  estado: EstadoTarea;
  asignada_a: string | null;
  creada_en: string;
  hecha_en: string | null;
}

const COLUMNAS_TAREA = 'id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en';

function aTarea(f: FilaTarea): TareaOperario {
  return {
    id: f.id,
    tipo: f.tipo,
    estacionId: f.estacion_id,
    vehiculoId: f.vehiculo_id,
    cantidad: f.cantidad,
    prioridad: f.prioridad,
    estado: f.estado,
    asignadaA: f.asignada_a,
    creadaEn: f.creada_en,
    hechaEn: f.hecha_en,
  };
}

/** Rol del usuario, o null si no existe (E0: los roles salen de la tabla usuario). */
function rolDe(db: Db, usuarioId: string): Rol | null {
  const fila = db.prepare('SELECT rol FROM usuario WHERE id = ?').get(usuarioId) as { rol: Rol } | undefined;
  return fila?.rol ?? null;
}

export type ResultadoColaTareas =
  | { ok: true; tareas: TareaOperario[] }
  | { ok: false; code: 'ROL_NO_AUTORIZADO' | 'PETICION_INVALIDA' };

/** US-26: la cola del OPERARIO con las tareas abiertas, ordenada por prioridad y antigüedad (CR2 W6). */
export function consultarColaTareas(db: Db, usuarioId: string): ResultadoColaTareas {
  const rol = rolDe(db, usuarioId);
  if (!rol) return { ok: false, code: 'PETICION_INVALIDA' };
  if (!puedeAtenderTareas(rol)) return { ok: false, code: 'ROL_NO_AUTORIZADO' };

  const huecos = ESTADOS_EN_COLA.map(() => '?').join(', ');
  const filas = db
    .prepare(`SELECT ${COLUMNAS_TAREA} FROM tarea WHERE estado IN (${huecos})`)
    .all(...ESTADOS_EN_COLA) as FilaTarea[];
  return { ok: true, tareas: ordenarCola(filas.map(aTarea)) };
}
