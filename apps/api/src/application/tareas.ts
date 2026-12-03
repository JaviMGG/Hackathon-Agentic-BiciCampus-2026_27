// Casos de uso de las tareas del operario (CR2): consultar la cola (US-26) y tomar una tarea (US-27).
// Leen el estado, llaman al dominio y guardan.
import type { Rol } from '../domain/incidencias.js';
import type { EstadoTarea, Prioridad, TipoTarea } from '../domain/rebalanceo.js';
import {
  ESTADOS_EN_COLA,
  ordenarCola,
  tomarTarea,
  type ErrorToma,
  type TareaOperario,
} from '../domain/tareas.js';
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

/**
 * US-26: la cola de tareas abiertas, ordenada por prioridad y antigüedad (CR2 W6).
 * La épica no define quién puede consultarla ni con qué error (CR2.md, notas): no se filtra por rol.
 */
export function consultarColaTareas(db: Db): TareaOperario[] {
  const huecos = ESTADOS_EN_COLA.map(() => '?').join(', ');
  const filas = db
    .prepare(`SELECT ${COLUMNAS_TAREA} FROM tarea WHERE estado IN (${huecos})`)
    .all(...ESTADOS_EN_COLA) as FilaTarea[];
  return ordenarCola(filas.map(aTarea));
}

export type ResultadoTomarTarea = { ok: true; tarea: TareaOperario } | { ok: false; code: ErrorToma | 'PETICION_INVALIDA' };

/**
 * US-27: el OPERARIO toma una tarea PENDIENTE (CR2 W7). Usuario inexistente → 422 (ADR-009); después, las reglas
 * del dominio. La lectura del cupo y la escritura van en una transacción.
 */
export function asignarTarea(db: Db, tareaId: string, usuarioId: string): ResultadoTomarTarea {
  const usuario = db.prepare('SELECT id, rol FROM usuario WHERE id = ?').get(usuarioId) as
    | { id: string; rol: Rol }
    | undefined;
  if (!usuario) return { ok: false, code: 'PETICION_INVALIDA' };

  return db.transaction((): ResultadoTomarTarea => {
    const fila = db.prepare(`SELECT ${COLUMNAS_TAREA} FROM tarea WHERE id = ?`).get(tareaId) as FilaTarea | undefined;
    const { n: asignadas } = db
      .prepare("SELECT COUNT(*) AS n FROM tarea WHERE estado = 'ASIGNADA' AND asignada_a = ?")
      .get(usuario.id) as { n: number };

    const resultado = tomarTarea(fila ? aTarea(fila) : null, usuario, asignadas);
    if (!resultado.ok) return resultado;

    db.prepare("UPDATE tarea SET estado = 'ASIGNADA', asignada_a = ? WHERE id = ? AND estado = 'PENDIENTE'").run(
      usuario.id,
      tareaId,
    );
    return resultado;
  })();
}
