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
const OCUPAN_DOCK: ReadonlySet<EstadoVehiculo> = new Set<EstadoVehiculo>(['DISPONIBLE', 'RESERVADO', 'AVERIADO']);

/** E1 R4: LLENA gana a VACIA cuando se cumplen las dos. */
export function semaforo(docksLibres: number, disponibles: number): Semaforo {
  if (docksLibres === 0) return 'LLENA';
  if (disponibles === 0) return 'VACIA';
  return 'NORMAL';
}

export function disponibilidadEstaciones(estaciones: Estacion[], vehiculos: Vehiculo[]): DisponibilidadEstacion[] {
  return estaciones
    .filter((e) => e.activa) // R1
    .map((e) => {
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
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')); // R7
}
