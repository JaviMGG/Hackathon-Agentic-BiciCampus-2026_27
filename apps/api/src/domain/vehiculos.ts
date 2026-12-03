// Búsqueda de vehículos (E1 R1, R5, R6, R7; CR1 C4 y C8). Función pura: sin BD ni reloj.
import {
  vehiculoFicha,
  type Estacion,
  type EstadoVehiculo,
  type TipoVehiculo,
  type VehiculoConBateria,
  type VehiculoFicha,
} from './estaciones.js';

export interface VehiculoCatalogo extends VehiculoConBateria {
  zonaId: string | null;
}

export interface FiltrosVehiculos {
  tipo?: TipoVehiculo;
  estacionId?: string;
  soloDisponibles?: boolean;
  bateriaMin?: number;
  estado?: EstadoVehiculo;
}

export interface VehiculoBuscado extends VehiculoFicha {
  estacionId: string | null;
  zonaId: string | null;
}

/** Todos los filtros indicados se combinan con Y (E1 R5). */
export function buscarVehiculos(
  vehiculos: VehiculoCatalogo[],
  estaciones: Estacion[],
  filtros: FiltrosVehiculos,
): VehiculoBuscado[] {
  const inactivas = new Set(estaciones.filter((e) => !e.activa).map((e) => e.id));

  return vehiculos
    .filter((v) => v.estacionId === null || !inactivas.has(v.estacionId)) // R1; los fuera de estación no tienen estación
    .filter((v) => filtros.tipo === undefined || v.tipo === filtros.tipo)
    .filter((v) => filtros.estacionId === undefined || v.estacionId === filtros.estacionId)
    .filter((v) => !filtros.soloDisponibles || v.estado === 'DISPONIBLE') // CR1 C4: FUERA_DE_ESTACION no cuenta
    .filter((v) => filtros.estado === undefined || v.estado === filtros.estado) // CR1 C8
    .filter(
      // R5: bateriaMin solo devuelve patinetes; las bicis no tienen batería
      (v) => filtros.bateriaMin === undefined || (v.tipo === 'PATINETE' && v.bateria !== null && v.bateria >= filtros.bateriaMin),
    )
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)) // R7
    .map((v) => ({ ...vehiculoFicha(v), estacionId: v.estacionId, zonaId: v.zonaId })); // R6 en vehiculoFicha
}
