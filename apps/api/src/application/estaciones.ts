import { disponibilidadEstaciones, type DisponibilidadEstacion, type Estacion, type Vehiculo } from '../domain/estaciones.js';
import type { Db } from '../infra/db.js';

/** Caso de uso de US-1: lee el estado y delega las reglas en el dominio. */
export function listarEstaciones(db: Db): DisponibilidadEstacion[] {
  const estaciones = db
    .prepare('SELECT id, nombre, capacidad, activa FROM estacion')
    .all()
    .map((r) => {
      const f = r as { id: string; nombre: string; capacidad: number; activa: number };
      return { id: f.id, nombre: f.nombre, capacidad: f.capacidad, activa: f.activa === 1 } satisfies Estacion;
    });
  const vehiculos = db
    .prepare('SELECT id, tipo, estacion_id, estado FROM vehiculo')
    .all()
    .map((r) => {
      const f = r as { id: string; tipo: Vehiculo['tipo']; estacion_id: string | null; estado: Vehiculo['estado'] };
      return { id: f.id, tipo: f.tipo, estacionId: f.estacion_id, estado: f.estado } satisfies Vehiculo;
    });
  return disponibilidadEstaciones(estaciones, vehiculos);
}
