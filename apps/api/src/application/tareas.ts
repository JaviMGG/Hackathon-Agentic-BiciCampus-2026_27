// Casos de uso de las tareas del operario (CR2): consultar la cola (US-26), tomar una tarea (US-27) y completarla
// (US-28). Leen el estado, llaman al dominio y guardan.
import { OCUPAN_DOCK, type EstadoVehiculo } from '../domain/estaciones.js';
import type { Rol } from '../domain/incidencias.js';
import type { EstadoTarea, Prioridad, TipoTarea } from '../domain/rebalanceo.js';
import { esRecogible, validarEstacionDestino } from '../domain/recogida.js';
import {
  BATERIA_RECARGADA,
  ESTADOS_EN_COLA,
  completarTarea,
  esCompletablePor,
  extremosMovimiento,
  ordenarCola,
  tomarTarea,
  validarMovimiento,
  type ErrorMovimiento,
  puedeVerColaTareas,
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

export type ResultadoColaTareas =
  | { ok: true; tareas: TareaOperario[] }
  | { ok: false; code: 'PETICION_INVALIDA' | 'ROL_NO_AUTORIZADO' };

/**
 * US-26: la cola de tareas abiertas, ordenada por prioridad y antigüedad (CR2 W6).
 * CR2 no define quién puede consultarla; ADR-015 (tras la auditoría de seguridad de E4): usuario inexistente → 422
 * PETICION_INVALIDA (ADR-009) y rol distinto de OPERARIO → 409 ROL_NO_AUTORIZADO, como E4 R8.
 */
export function consultarColaTareas(db: Db, usuarioId: string): ResultadoColaTareas {
  const usuario = db.prepare('SELECT rol FROM usuario WHERE id = ?').get(usuarioId) as { rol: Rol } | undefined;
  if (!usuario) return { ok: false, code: 'PETICION_INVALIDA' };
  if (!puedeVerColaTareas(usuario.rol)) return { ok: false, code: 'ROL_NO_AUTORIZADO' };

  const huecos = ESTADOS_EN_COLA.map(() => '?').join(', ');
  const filas = db
    .prepare(`SELECT ${COLUMNAS_TAREA} FROM tarea WHERE estado IN (${huecos})`)
    .all(...ESTADOS_EN_COLA) as FilaTarea[];
  return { ok: true, tareas: ordenarCola(filas.map(aTarea)) };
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

/**
 * Datos del cuerpo al completar (CR2 W8): REPONER usa origenId y RETIRAR destinoId, los dos con vehiculoIds; RECOGER
 * usa estacionId; RECARGAR no usa ninguno.
 */
export interface DatosCompletar {
  origenId?: string;
  destinoId?: string;
  /** Sin repetir (lo valida la ruta). Si falta, son 0 vehículos (W9). */
  vehiculoIds?: string[];
  estacionId?: string;
}

export type ResultadoCompletar =
  | { ok: true; tarea: TareaOperario }
  | { ok: false; code: ErrorMovimiento | 'NO_ENCONTRADO' | 'PETICION_INVALIDA' | 'TIPO_NO_APLICABLE' };

/**
 * US-28 y US-29: el operario completa una tarea que tiene ASIGNADA (CR2 W8–W9). Usuario inexistente → 422 (ADR-009);
 * tarea inexistente, no ASIGNADA o ajena → 404. Todo se lee, se valida y se guarda en una transacción: o se aplican
 * todos los cambios de los vehículos y la tarea pasa a HECHA, o no cambia nada.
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

    switch (tarea.tipo) {
      case 'REPONER':
      case 'RETIRAR':
        return completarMovimiento(db, tarea, datos, now);
      case 'RECOGER':
        return completarRecogida(db, tarea, datos, now);
      case 'RECARGAR':
        return completarRecarga(db, tarea, now);
    }
  })();
}

/** Vehículos presentes en una estación (E1 R2: DISPONIBLE, RESERVADO y AVERIADO ocupan dock). */
function presentesEn(db: Db, estacionId: string): number {
  const ocupan = [...OCUPAN_DOCK];
  const { n } = db
    .prepare(`SELECT COUNT(*) AS n FROM vehiculo WHERE estacion_id = ? AND estado IN (${ocupan.map(() => '?').join(', ')})`)
    .get(estacionId, ...ocupan) as { n: number };
  return n;
}

/** El vehículo de una tarea RECOGER o RECARGAR, o undefined si no existe (404, ADR-009). */
function vehiculoDe(db: Db, tarea: TareaOperario): { estado: EstadoVehiculo } | undefined {
  if (tarea.vehiculoId === null) return undefined;
  return db.prepare('SELECT estado FROM vehiculo WHERE id = ?').get(tarea.vehiculoId) as { estado: EstadoVehiculo } | undefined;
}

/**
 * US-29, RECOGER con { estacionId }: aplica la regla de recoger de CR1 C7 (US-11) con sus mismas funciones de dominio.
 * Solo se recoge un vehículo FUERA_DE_ESTACION (VEHICULO_NO_DISPONIBLE); la estación debe existir y estar activa
 * (E2 R8) y tener un dock libre (E2 R9, ESTACION_LLENA). El vehículo queda DISPONIBLE en la estación y sin zona.
 */
function completarRecogida(db: Db, tarea: TareaOperario, datos: DatosCompletar, now: Date): ResultadoCompletar {
  if (!datos.estacionId) return { ok: false, code: 'PETICION_INVALIDA' };
  const vehiculo = vehiculoDe(db, tarea);
  if (!vehiculo) return { ok: false, code: 'NO_ENCONTRADO' };
  if (!esRecogible(vehiculo.estado)) return { ok: false, code: 'VEHICULO_NO_DISPONIBLE' };

  const estacion = db.prepare('SELECT capacidad, activa FROM estacion WHERE id = ?').get(datos.estacionId) as
    | { capacidad: number; activa: number }
    | undefined;
  const error = validarEstacionDestino({
    estacion: estacion ? { capacidad: estacion.capacidad, activa: estacion.activa === 1 } : null,
    ocupados: presentesEn(db, datos.estacionId),
  });
  if (error) return { ok: false, code: error };

  db.prepare("UPDATE vehiculo SET estado = 'DISPONIBLE', estacion_id = ?, zona_id = NULL WHERE id = ?").run(
    datos.estacionId,
    tarea.vehiculoId,
  );
  return cerrarTarea(db, tarea, now);
}

/** US-29, RECARGAR (sin datos): la batería del patinete pasa al 100 % (CR2 W8). */
function completarRecarga(db: Db, tarea: TareaOperario, now: Date): ResultadoCompletar {
  if (tarea.vehiculoId === null) return { ok: false, code: 'NO_ENCONTRADO' };
  const vehiculo = db.prepare('SELECT tipo, estado FROM vehiculo WHERE id = ?').get(tarea.vehiculoId) as
    | { tipo: 'BICI' | 'PATINETE'; estado: EstadoVehiculo }
    | undefined;
  if (!vehiculo) return { ok: false, code: 'NO_ENCONTRADO' };
  // Solo los patinetes tienen batería (E1 R5). Y no se recarga un vehículo que está en un viaje.
  if (vehiculo.tipo !== 'PATINETE') return { ok: false, code: 'TIPO_NO_APLICABLE' };
  if (vehiculo.estado === 'EN_USO') return { ok: false, code: 'VEHICULO_NO_DISPONIBLE' };
  db.prepare('UPDATE vehiculo SET bateria = ? WHERE id = ?').run(BATERIA_RECARGADA, tarea.vehiculoId);
  return cerrarTarea(db, tarea, now);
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

  const error = validarMovimiento({
    vehiculoIds,
    vehiculos,
    origenId: extremos.origenId,
    destino: destino ? { capacidad: destino.capacidad, activa: destino.activa === 1 } : null,
    presentesDestino: presentesEn(db, extremos.destinoId),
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
