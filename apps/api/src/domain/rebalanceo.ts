// Proceso de rebalanceo (CR2 W1–W6, W10). Función pura: sin BD; la hora llega como parámetro.
import { fichaEstacion, MARCA_BATERIA_BAJA, type Estacion, type VehiculoConBateria } from './estaciones.js';

export type TipoTarea = 'REPONER' | 'RETIRAR' | 'RECOGER' | 'RECARGAR';
export type EstadoTarea = 'PENDIENTE' | 'ASIGNADA' | 'HECHA' | 'CANCELADA';
export type Prioridad = 'ALTA' | 'MEDIA' | 'BAJA';

export interface NuevaTarea {
  tipo: TipoTarea;
  estacionId: string | null;
  vehiculoId: string | null;
  cantidad: number | null;
  prioridad: Prioridad;
}

export interface Tarea extends NuevaTarea {
  id: string;
  estado: EstadoTarea;
}

export interface EstadoRebalanceo {
  estaciones: Estacion[];
  vehiculos: VehiculoConBateria[];
  tareas: Tarea[];
}

export interface PlanRebalanceo {
  ejecutado: boolean;
  crear: NuevaTarea[];
  /** Ids de las tareas PENDIENTE que pasan a CANCELADA. */
  cancelar: string[];
}

const HORA_MADRID = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Madrid',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const APERTURA = 7 * 60;
const CIERRE = 22 * 60;

/** W1: de 07:00 a 22:00 (Europe/Madrid), ambos incluidos. */
export function enHorarioDeRebalanceo(now: Date): boolean {
  const [hora, minuto] = HORA_MADRID.format(now).split(':').map(Number);
  const minutos = hora * 60 + minuto;
  return minutos >= APERTURA && minutos <= CIERRE;
}

/** W5: una tarea es «la misma» por tipo y estación (REPONER, RETIRAR) o tipo y vehículo (RECOGER, RECARGAR). */
function clave(t: Pick<NuevaTarea, 'tipo' | 'estacionId' | 'vehiculoId'>): string {
  const sujeto = t.tipo === 'REPONER' || t.tipo === 'RETIRAR' ? t.estacionId : t.vehiculoId;
  return `${t.tipo}:${sujeto}`;
}

// W2 y W3: los porcentajes se comparan en enteros, contra el valor exacto y sin redondear.
export const necesitaReponer = (capacidad: number, reservables: number): boolean => reservables * 4 < capacidad; // < 25 %
export const cantidadReponer = (capacidad: number, reservables: number): number => Math.ceil(capacidad / 2) - reservables;
export const necesitaRetirar = (capacidad: number, docksLibres: number): boolean => docksLibres * 10 < capacidad; // < 10 %
export const cantidadRetirar = (capacidad: number, docksLibres: number): number => Math.ceil(capacidad / 4) - docksLibres;

/** W6: ALTA cuando no queda ningún reservable (REPONER) o ningún dock libre (RETIRAR). */
const prioridadDeEstacion = (quedan: number): Prioridad => (quedan === 0 ? 'ALTA' : 'MEDIA');

/** Tareas de reposición, retirada y recarga de una estación activa. Reservables y docks libres, como en E1 (R2, R3, R6). */
function tareasDeEstacion(estacion: Estacion, vehiculos: VehiculoConBateria[]): NuevaTarea[] {
  const ficha = fichaEstacion(estacion, vehiculos);
  if (!ficha) return []; // W1: solo estaciones activas

  const { capacidad, docksLibres } = ficha;
  const reservables = ficha.vehiculos.filter((v) => v.reservable).length;
  const base = { estacionId: estacion.id, vehiculoId: null };
  const tareas: NuevaTarea[] = [];

  if (necesitaReponer(capacidad, reservables)) {
    tareas.push({ ...base, tipo: 'REPONER', cantidad: cantidadReponer(capacidad, reservables), prioridad: prioridadDeEstacion(reservables) });
  }
  if (necesitaRetirar(capacidad, docksLibres)) {
    tareas.push({ ...base, tipo: 'RETIRAR', cantidad: cantidadRetirar(capacidad, docksLibres), prioridad: prioridadDeEstacion(docksLibres) });
  }
  // W4: patinetes DISPONIBLES en la estación con batería por debajo del mínimo de E1 R6.
  for (const v of ficha.vehiculos) {
    if (v.estado === 'DISPONIBLE' && v.marca === MARCA_BATERIA_BAJA) {
      tareas.push({ tipo: 'RECARGAR', estacionId: estacion.id, vehiculoId: v.id, cantidad: null, prioridad: 'BAJA' }); // W6
    }
  }
  return tareas;
}

/** W4: una RECOGER por cada vehículo fuera de estación (CR1); no pertenece a ninguna estación. */
function tareasDeRecogida(vehiculos: VehiculoConBateria[]): NuevaTarea[] {
  return vehiculos
    .filter((v) => v.estado === 'FUERA_DE_ESTACION')
    .map((v) => ({ tipo: 'RECOGER', estacionId: null, vehiculoId: v.id, cantidad: null, prioridad: 'BAJA' })); // W6
}

/** Tareas cuya condición se cumple ahora. */
function tareasNecesarias({ estaciones, vehiculos }: EstadoRebalanceo): NuevaTarea[] {
  return [...estaciones.flatMap((e) => tareasDeEstacion(e, vehiculos)), ...tareasDeRecogida(vehiculos)];
}

export function planificarRebalanceo(estado: EstadoRebalanceo, now: Date): PlanRebalanceo {
  if (!enHorarioDeRebalanceo(now)) return { ejecutado: false, crear: [], cancelar: [] };

  const necesarias = tareasNecesarias(estado);
  const vigentes = new Set(necesarias.map(clave));
  const abiertas = new Set(
    estado.tareas.filter((t) => t.estado === 'PENDIENTE' || t.estado === 'ASIGNADA').map(clave),
  );

  return {
    ejecutado: true,
    crear: necesarias.filter((t) => !abiertas.has(clave(t))), // W5
    cancelar: estado.tareas
      .filter((t) => t.estado === 'PENDIENTE' && !vigentes.has(clave(t)))
      .map((t) => t.id), // W10
  };
}
