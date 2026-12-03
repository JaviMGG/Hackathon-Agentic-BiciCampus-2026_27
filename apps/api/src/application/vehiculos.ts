import type { Estacion } from '../domain/estaciones.js';
import { buscarVehiculos, type FiltrosVehiculos, type VehiculoBuscado, type VehiculoCatalogo } from '../domain/vehiculos.js';
import type { Db } from '../infra/db.js';

/** Caso de uso de US-3: lee el estado y delega las reglas en el dominio. */
export function listarVehiculos(db: Db, filtros: FiltrosVehiculos): VehiculoBuscado[] {
  const estaciones = (
    db.prepare('SELECT id, nombre, capacidad, activa FROM estacion').all() as Array<{
      id: string;
      nombre: string;
      capacidad: number;
      activa: number;
    }>
  ).map((f): Estacion => ({ id: f.id, nombre: f.nombre, capacidad: f.capacidad, activa: f.activa === 1 }));

  const vehiculos = (
    db.prepare('SELECT id, tipo, estacion_id, zona_id, estado, bateria FROM vehiculo').all() as Array<{
      id: string;
      tipo: VehiculoCatalogo['tipo'];
      estacion_id: string | null;
      zona_id: string | null;
      estado: VehiculoCatalogo['estado'];
      bateria: number | null;
    }>
  ).map(
    (f): VehiculoCatalogo => ({
      id: f.id,
      tipo: f.tipo,
      estacionId: f.estacion_id,
      zonaId: f.zona_id,
      estado: f.estado,
      bateria: f.bateria,
    }),
  );

  return buscarVehiculos(vehiculos, estaciones, filtros);
}
