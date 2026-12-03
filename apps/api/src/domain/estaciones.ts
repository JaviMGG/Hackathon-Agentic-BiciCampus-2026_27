// Disponibilidad de estaciones (E1 R1–R4 y R7; CR1 C4). Funciones puras: sin BD ni reloj.

export type EstadoVehiculo = 'DISPONIBLE' | 'RESERVADO' | 'EN_USO' | 'AVERIADO' | 'FUERA_DE_ESTACION';
export type TipoVehiculo = 'BICI' | 'PATINETE';
export type Semaforo = 'VACIA' | 'LLENA' | 'NORMAL';

export interface Estacion {
  id: string;
  nombre: string;
  capacidad: number;
  activa: boolean;
}

export interface Vehiculo {
  id: string;
  tipo: TipoVehiculo;
  estacionId: string | null;
  estado: EstadoVehiculo;
}

export interface DisponibilidadEstacion {
  id: string;
  nombre: string;
  bicisDisponibles: number;
  patinetesDisponibles: number;
  docksLibres: number;
  semaforo: Semaforo;
}

// E1 R2: ocupan dock los DISPONIBLE, RESERVADO y AVERIADO. EN_USO y FUERA_DE_ESTACION (CR1 C4) no.
export const OCUPAN_DOCK: ReadonlySet<EstadoVehiculo> = new Set<EstadoVehiculo>(['DISPONIBLE', 'RESERVADO', 'AVERIADO']);

/** E1 R4: LLENA gana a VACIA cuando se cumplen las dos. */
export function semaforo(docksLibres: number, disponibles: number): Semaforo {
  if (docksLibres === 0) return 'LLENA';
  if (disponibles === 0) return 'VACIA';
  return 'NORMAL';
}

/** Disponibilidad de una estación a partir de los vehículos que tiene asignados (E1 R2–R4). */
function disponibilidadDe(e: Estacion, vehiculos: Vehiculo[]): DisponibilidadEstacion {
  const suyos = vehiculos.filter((v) => v.estacionId === e.id);
  const presentes = suyos.filter((v) => OCUPAN_DOCK.has(v.estado)).length;
  const disponibles = suyos.filter((v) => v.estado === 'DISPONIBLE'); // R3
  const docksLibres = e.capacidad - presentes;
  return {
    id: e.id,
    nombre: e.nombre,
    bicisDisponibles: disponibles.filter((v) => v.tipo === 'BICI').length,
    patinetesDisponibles: disponibles.filter((v) => v.tipo === 'PATINETE').length,
    docksLibres,
    semaforo: semaforo(docksLibres, disponibles.length),
  };
}

export function disponibilidadEstaciones(estaciones: Estacion[], vehiculos: Vehiculo[]): DisponibilidadEstacion[] {
  return estaciones
    .filter((e) => e.activa) // R1
    .map((e) => disponibilidadDe(e, vehiculos))
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); // R7
}

// ---------- Ficha de estación (US-2) ----------

export type VehiculoConBateria = Vehiculo & { bateria: number | null };

export const MARCA_BATERIA_BAJA = 'batería baja';
const BATERIA_MINIMA = 20; // E1 R6: por debajo de este porcentaje el patinete no es reservable

export interface VehiculoFicha {
  id: string;
  tipo: TipoVehiculo;
  estado: EstadoVehiculo;
  bateria: number | null;
  reservable: boolean;
  marca: string | null;
}

export interface FichaEstacion extends DisponibilidadEstacion {
  capacidad: number;
  vehiculos: VehiculoFicha[];
}

/** E1 R6: un patinete con batería < 20 % se muestra, pero no es reservable y lleva la marca. */
export function vehiculoFicha(v: VehiculoConBateria): VehiculoFicha {
  const bateriaBaja = v.tipo === 'PATINETE' && v.bateria !== null && v.bateria < BATERIA_MINIMA;
  return {
    id: v.id,
    tipo: v.tipo,
    estado: v.estado,
    bateria: v.bateria,
    reservable: v.estado === 'DISPONIBLE' && !bateriaBaja,
    marca: bateriaBaja ? MARCA_BATERIA_BAJA : null,
  };
}

/** Ficha de una estación activa, o `null` si está inactiva (E1 R1). Vehículos presentes, por id (R7). */
export function fichaEstacion(estacion: Estacion, vehiculos: VehiculoConBateria[]): FichaEstacion | null {
  if (!estacion.activa) return null;
  const presentes = vehiculos.filter((v) => v.estacionId === estacion.id && OCUPAN_DOCK.has(v.estado));
  return {
    ...disponibilidadDe(estacion, vehiculos),
    capacidad: estacion.capacidad,
    vehiculos: presentes.map(vehiculoFicha).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
  };
}
