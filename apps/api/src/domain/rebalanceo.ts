// Proceso de rebalanceo (CR2 W1, W5, W10). Función pura: sin BD; la hora llega como parámetro.
import { vehiculoFicha, type Estacion, type VehiculoConBateria } from './estaciones.js';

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

/** W2 (solo la condición): menos del 25 % de la capacidad en reservables, sin redondear. */
function faltanVehiculos(e: Estacion, vehiculos: VehiculoConBateria[]): boolean {
  const reservables = vehiculos.filter((v) => v.estacionId === e.id && vehiculoFicha(v).reservable).length;
  return reservables * 4 < e.capacidad;
}

/** Tipos cuya condición evalúa el proceso. W10 no puede cancelar una tarea de un tipo sin evaluar. */
const TIPOS_EVALUADOS: ReadonlySet<TipoTarea> = new Set<TipoTarea>(['REPONER']);

/** Tareas cuya condición se cumple ahora en las estaciones activas (W1). */
function tareasNecesarias({ estaciones, vehiculos }: EstadoRebalanceo): NuevaTarea[] {
  return estaciones
    .filter((e) => e.activa && faltanVehiculos(e, vehiculos))
    .map((e) => ({ tipo: 'REPONER', estacionId: e.id, vehiculoId: null, cantidad: null, prioridad: 'MEDIA' }));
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
      .filter((t) => t.estado === 'PENDIENTE' && TIPOS_EVALUADOS.has(t.tipo) && !vigentes.has(clave(t)))
      .map((t) => t.id), // W10
  };
}
