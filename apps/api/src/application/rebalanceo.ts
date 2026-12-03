import { randomUUID } from 'node:crypto';
import type { Estacion, VehiculoConBateria } from '../domain/estaciones.js';
import { planificarRebalanceo, type Tarea } from '../domain/rebalanceo.js';
import type { Db } from '../infra/db.js';

export interface ResultadoRebalanceo {
  ejecutado: boolean;
  creadas: number;
  canceladas: number;
}

/** Caso de uso de US-23: lee el estado, pide el plan al dominio y lo guarda en una transacción. */
export function ejecutarRebalanceo(db: Db, ahora: () => Date): ResultadoRebalanceo {
  const now = ahora();
  return db.transaction((): ResultadoRebalanceo => {
    const estaciones = (
      db.prepare('SELECT id, nombre, capacidad, activa FROM estacion').all() as Array<{
        id: string;
        nombre: string;
        capacidad: number;
        activa: number;
      }>
    ).map((f): Estacion => ({ id: f.id, nombre: f.nombre, capacidad: f.capacidad, activa: f.activa === 1 }));

    const vehiculos = db
      .prepare('SELECT id, tipo, estacion_id AS estacionId, estado, bateria FROM vehiculo')
      .all() as VehiculoConBateria[];

    const tareas = db
      .prepare(
        `SELECT id, tipo, estacion_id AS estacionId, vehiculo_id AS vehiculoId, cantidad, prioridad, estado
         FROM tarea WHERE estado IN ('PENDIENTE', 'ASIGNADA')`,
      )
      .all() as Tarea[];

    const plan = planificarRebalanceo({ estaciones, vehiculos, tareas }, now);

    const cancelar = db.prepare("UPDATE tarea SET estado = 'CANCELADA' WHERE id = ?");
    for (const id of plan.cancelar) cancelar.run(id);

    const insertar = db.prepare(
      `INSERT INTO tarea (id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en)
       VALUES (?, ?, ?, ?, ?, ?, 'PENDIENTE', NULL, ?, NULL)`,
    );
    for (const t of plan.crear) {
      insertar.run(`T-${randomUUID()}`, t.tipo, t.estacionId, t.vehiculoId, t.cantidad, t.prioridad, now.toISOString());
    }

    return { ejecutado: plan.ejecutado, creadas: plan.crear.length, canceladas: plan.cancelar.length };
  })();
}
