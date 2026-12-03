// Casos de uso de las tareas del operario (CR2): consultar la cola (US-26), tomar una tarea (US-27) y completarla
// (US-28). Leen el estado, llaman al dominio y guardan.
import { OCUPAN_DOCK, type EstadoVehiculo } from '../domain/estaciones.js';
import type { Rol } from '../domain/incidencias.js';
import type { EstadoTarea, Prioridad, TipoTarea } from '../domain/rebalanceo.js';
import {
  ESTADOS_EN_COLA,
  completarTarea,
  esCompletablePor,
  extremosMovimiento,
  ordenarCola,
  tomarTarea,
  validarMovimiento,
  type ErrorMovimiento,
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

/** Datos del cuerpo al completar: REPONER usa origenId y RETIRAR destinoId, los dos con vehiculoIds (CR2 W8). */
export interface DatosCompletar {
  origenId?: string;
  destinoId?: string;
  /** Sin repetir (lo valida la ruta). Si falta, son 0 vehículos (W9). */
  vehiculoIds?: string[];
}

export type ResultadoCompletar =
  | { ok: true; tarea: TareaOperario }
  | { ok: false; code: ErrorMovimiento | 'NO_ENCONTRADO' | 'PETICION_INVALIDA' };

/**
 * US-28: el operario completa una tarea que tiene ASIGNADA (CR2 W8–W9). Usuario inexistente → 422 (ADR-009); tarea
 * inexistente, no ASIGNADA o ajena → 404. Todo se lee, se valida y se guarda en una transacción: o se mueven todos los
 * vehículos y la tarea pasa a HECHA, o no cambia nada.
 */
export function completarTareaOperario(
  db: Db,
  tareaId: string,
  usuarioId: string,
  datos: DatosCompletar,
  now: Date,
): ResultadoCompletar {
  const usuario = db.prepare('SELECT id FROM usuario WHERE id = ?').get(usuarioId);
  if (!usuario) return { ok: false, code: 'PETICION_INVALIDA' };

  return db.transaction((): ResultadoCompletar => {
    const fila = db.prepare(`SELECT ${COLUMNAS_TAREA} FROM tarea WHERE id = ?`).get(tareaId) as FilaTarea | undefined;
    const tarea = fila ? aTarea(fila) : null;
    if (!esCompletablePor(tarea, usuarioId)) return { ok: false, code: 'NO_ENCONTRADO' };

    if (tarea.tipo === 'REPONER' || tarea.tipo === 'RETIRAR') return completarMovimiento(db, tarea, datos, now);
    // RECOGER y RECARGAR se completan en US-29 (fuera de alcance aquí).
    return { ok: false, code: 'NO_ENCONTRADO' };
  })();
}

/** REPONER y RETIRAR: mueve los vehículos de origen a destino y cierra la tarea. Se llama dentro de la transacción. */
function completarMovimiento(db: Db, tarea: TareaOperario, datos: DatosCompletar, now: Date): ResultadoCompletar {
  const extremos = extremosMovimiento(tarea, datos);
  if (!extremos) return { ok: false, code: 'PETICION_INVALIDA' };

  const vehiculoIds = datos.vehiculoIds ?? [];
  const leerVehiculo = db.prepare('SELECT id, estacion_id AS estacionId, estado FROM vehiculo WHERE id = ?');
  const vehiculos = vehiculoIds
    .map((id) => leerVehiculo.get(id) as { id: string; estacionId: string | null; estado: EstadoVehiculo } | undefined)
    .filter((v) => v !== undefined);

  const destino = db.prepare('SELECT capacidad, activa FROM estacion WHERE id = ?').get(extremos.destinoId) as
    | { capacidad: number; activa: number }
    | undefined;
  const ocupan = [...OCUPAN_DOCK];
  const { n: presentesDestino } = db
    .prepare(`SELECT COUNT(*) AS n FROM vehiculo WHERE estacion_id = ? AND estado IN (${ocupan.map(() => '?').join(', ')})`)
    .get(extremos.destinoId, ...ocupan) as { n: number };

  const error = validarMovimiento({
    vehiculoIds,
    vehiculos,
    origenId: extremos.origenId,
    destino: destino ? { capacidad: destino.capacidad, activa: destino.activa === 1 } : null,
    presentesDestino,
  });
  if (error) return { ok: false, code: error };

  const mover = db.prepare('UPDATE vehiculo SET estacion_id = ? WHERE id = ?');
  for (const id of vehiculoIds) mover.run(extremos.destinoId, id);
  return cerrarTarea(db, tarea, now);
}

/** La tarea pasa a HECHA con hechaEn = now (CR2 W8). */
function cerrarTarea(db: Db, tarea: TareaOperario, now: Date): ResultadoCompletar {
  const hecha = completarTarea(tarea, now);
  db.prepare("UPDATE tarea SET estado = 'HECHA', hecha_en = ? WHERE id = ?").run(hecha.hechaEn, tarea.id);
  return { ok: true, tarea: hecha };
}
