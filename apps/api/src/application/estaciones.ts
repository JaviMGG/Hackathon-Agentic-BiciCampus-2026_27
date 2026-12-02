import {
  disponibilidadEstaciones,
  fichaEstacion,
  type DisponibilidadEstacion,
  type Estacion,
  type FichaEstacion,
  type Vehiculo,
  type VehiculoConBateria,
} from '../domain/estaciones.js';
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

/** Caso de uso de US-2: ficha de una estación, o `null` si no existe o está inactiva. */
export function obtenerFicha(db: Db, id: string): FichaEstacion | null {
  const fila = db.prepare('SELECT id, nombre, capacidad, activa FROM estacion WHERE id = ?').get(id) as
    | { id: string; nombre: string; capacidad: number; activa: number }
    | undefined;
  if (!fila) return null;
  const estacion: Estacion = { id: fila.id, nombre: fila.nombre, capacidad: fila.capacidad, activa: fila.activa === 1 };
  const vehiculos = (
    db.prepare('SELECT id, tipo, estacion_id, estado, bateria FROM vehiculo WHERE estacion_id = ?').all(id) as Array<{
      id: string;
      tipo: VehiculoConBateria['tipo'];
      estacion_id: string | null;
      estado: VehiculoConBateria['estado'];
      bateria: number | null;
    }>
  ).map((f) => ({ id: f.id, tipo: f.tipo, estacionId: f.estacion_id, estado: f.estado, bateria: f.bateria }));
  return fichaEstacion(estacion, vehiculos);
}
