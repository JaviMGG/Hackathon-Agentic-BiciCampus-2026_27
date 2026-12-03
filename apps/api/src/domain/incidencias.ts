// Incidencias (E4). Funciones puras: el vehículo, las incidencias previas y la hora llegan como parámetros.
import { fechaMadrid } from './bonos.js';
import type { EstadoVehiculo, TipoVehiculo } from './estaciones.js';

export const TIPOS_INCIDENCIA = ['FRENOS', 'PINCHAZO', 'BATERIA', 'LUCES', 'CADENA', 'OTRO'] as const;
export type TipoIncidencia = (typeof TIPOS_INCIDENCIA)[number];
export type Gravedad = 'GRAVE' | 'LEVE';
export const ESTADOS_INCIDENCIA = ['ABIERTA', 'EN_REPARACION', 'RESUELTA'] as const;
export type EstadoIncidencia = (typeof ESTADOS_INCIDENCIA)[number];

export interface Incidencia {
  id: string;
  vehiculoId: string;
  usuarioId: string;
  tipo: TipoIncidencia;
  gravedad: Gravedad;
  descripcion: string;
  estado: EstadoIncidencia;
  creadaEn: string;
  resueltaEn: string | null;
}

export type ErrorReporte = 'DESCRIPCION_INVALIDA' | 'TIPO_NO_APLICABLE' | 'INCIDENCIA_DUPLICADA' | 'LIMITE_INCIDENCIAS';

/** E4 R1: la descripción tiene de 5 a 200 caracteres. */
const DESCRIPCION_MIN = 5;
const DESCRIPCION_MAX = 200;
/** E4 R4: máximo de incidencias por usuario y día natural. */
const MAX_INCIDENCIAS_DIA = 5;

/** E4 (tabla de gravedad): FRENOS y PINCHAZO son GRAVE; el resto, LEVE. */
export function gravedadDe(tipo: TipoIncidencia): Gravedad {
  return tipo === 'FRENOS' || tipo === 'PINCHAZO' ? 'GRAVE' : 'LEVE';
}

/** Sin resolver = ABIERTA o EN_REPARACION (E4 R3, R11 y KPI del panel). */
export function sinResolver(estado: EstadoIncidencia): boolean {
  return estado !== 'RESUELTA';
}

/** Descripción normalizada: sin espacios en los extremos. Es la que se valida y se guarda. */
export function normalizarDescripcion(descripcion: string): string {
  return descripcion.trim();
}

/** E4 R1: obligatoria y de 5 a 200 caracteres (puntos de código, no unidades UTF-16). */
function descripcionValida(descripcion: string | undefined): boolean {
  if (descripcion === undefined) return false;
  const largo = [...normalizarDescripcion(descripcion)].length;
  return largo >= DESCRIPCION_MIN && largo <= DESCRIPCION_MAX;
}

export interface DatosReporte {
  tipo: TipoIncidencia;
  descripcion: string | undefined;
  vehiculo: { id: string; tipo: TipoVehiculo };
  /** Incidencias que ya ha reportado el mismo usuario (cualquier vehículo y estado). */
  previasDelUsuario: Array<Pick<Incidencia, 'vehiculoId' | 'tipo' | 'estado'> & { creadaEn: Date }>;
  now: Date;
}

/** Primer error de la tabla de E4 (R1, R2, R3, R4) o null si se puede reportar. */
export function validarReporte({ tipo, descripcion, vehiculo, previasDelUsuario, now }: DatosReporte): ErrorReporte | null {
  if (!descripcionValida(descripcion)) return 'DESCRIPCION_INVALIDA';
  if (tipo === 'BATERIA' && vehiculo.tipo !== 'PATINETE') return 'TIPO_NO_APLICABLE';
  const duplicada = previasDelUsuario.some((i) => i.vehiculoId === vehiculo.id && i.tipo === tipo && sinResolver(i.estado));
  if (duplicada) return 'INCIDENCIA_DUPLICADA';
  const hoy = fechaMadrid(now);
  if (previasDelUsuario.filter((i) => fechaMadrid(i.creadaEn) === hoy).length >= MAX_INCIDENCIAS_DIA) return 'LIMITE_INCIDENCIAS';
  return null;
}

// ---------- US-18: efecto de una incidencia GRAVE (E4 R5, R7) ----------

export interface EfectoReporte {
  /** Nuevo estado del vehículo, o null si no cambia. */
  vehiculoEstado: 'AVERIADO' | null;
  /** La reserva ACTIVA del vehículo pasa a ANULADA. */
  anularReserva: boolean;
}

/**
 * E4 R5 y R6: una LEVE no cambia nada; una GRAVE deja el vehículo AVERIADO y, si estaba RESERVADO, anula la reserva.
 * Si está EN_USO no cambia ahora: el préstamo sigue y queda AVERIADO al devolverlo (`estadoTrasDevolver`).
 */
export function efectoDeReporte(gravedad: Gravedad, estadoVehiculo: EstadoVehiculo): EfectoReporte {
  if (gravedad === 'LEVE' || estadoVehiculo === 'EN_USO') return { vehiculoEstado: null, anularReserva: false };
  return { vehiculoEstado: 'AVERIADO', anularReserva: estadoVehiculo === 'RESERVADO' };
}

type IncidenciaDelVehiculo = Pick<Incidencia, 'usuarioId' | 'gravedad' | 'estado'> & { creadaEn: Date };

/** E4 R5: al devolverlo, un vehículo con alguna GRAVE sin resolver queda AVERIADO en lugar de DISPONIBLE. */
export function estadoTrasDevolver(incidenciasDelVehiculo: IncidenciaDelVehiculo[]): 'AVERIADO' | 'DISPONIBLE' {
  return incidenciasDelVehiculo.some((i) => i.gravedad === 'GRAVE' && sinResolver(i.estado)) ? 'AVERIADO' : 'DISPONIBLE';
}

/**
 * E4 R7: el viaje no se cobra si el titular reportó una GRAVE sobre el vehículo con su préstamo EN_CURSO
 * (entre el inicio y la devolución). Una LEVE, o una GRAVE de otro usuario, no anula el cobro.
 */
export function viajeSinCobro(
  prestamo: { usuarioId: string; inicio: Date },
  incidenciasDelVehiculo: IncidenciaDelVehiculo[],
  fin: Date,
): boolean {
  return incidenciasDelVehiculo.some(
    (i) =>
      i.gravedad === 'GRAVE' &&
      i.usuarioId === prestamo.usuarioId &&
      i.creadaEn.getTime() >= prestamo.inicio.getTime() &&
      i.creadaEn.getTime() <= fin.getTime(),
  );
}
