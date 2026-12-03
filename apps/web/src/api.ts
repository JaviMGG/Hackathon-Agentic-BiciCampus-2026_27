// Cliente tipado de la API de BiciCampus. Siempre rutas relativas /api/... (Vite las pasa al 3001).
// Las formas de las peticiones salen de los esquemas zod de apps/api/src/http/*.ts; las de reservar (US-4)
// y tareas (US-26–US-29) salen de sus ramas, aún sin fusionar.

export type Rol = 'USUARIO' | 'OPERARIO' | 'GESTOR';

export interface UsuarioDemo {
  id: string;
  nombre: string;
  rol: Rol;
}

// Usuarios semilla de E0. Sin login: se elige uno en la cabecera.
export const USUARIOS: UsuarioDemo[] = [
  { id: 'u1', nombre: 'Laia Ferrer', rol: 'USUARIO' },
  { id: 'u2', nombre: 'Marc Soler', rol: 'USUARIO' },
  { id: 'u3', nombre: 'Nerea Climent', rol: 'USUARIO' },
  { id: 'u4', nombre: 'Pau Gisbert', rol: 'OPERARIO' },
  { id: 'u5', nombre: 'Joan Martí', rol: 'GESTOR' },
];

export type TipoVehiculo = 'BICI' | 'PATINETE';
export type EstadoVehiculo = 'DISPONIBLE' | 'RESERVADO' | 'EN_USO' | 'AVERIADO' | 'FUERA_DE_ESTACION';

export interface Estacion {
  id: string;
  nombre: string;
  bicisDisponibles: number;
  patinetesDisponibles: number;
  docksLibres: number;
  semaforo: 'VACIA' | 'LLENA' | 'NORMAL';
}

export interface VehiculoFicha {
  id: string;
  tipo: TipoVehiculo;
  estado: EstadoVehiculo;
  bateria: number | null;
  reservable: boolean;
  marca: string | null;
}

export interface FichaEstacion extends Estacion {
  capacidad: number;
  vehiculos: VehiculoFicha[];
}

export interface Vehiculo extends VehiculoFicha {
  estacionId: string | null;
  zonaId: string | null;
}

export interface Zona {
  id: string;
  nombre: string;
  tipo: 'LIBRE' | 'PROHIBIDA';
}

export interface Prestamo {
  id: string;
  codigo: string;
  vehiculoId: string;
  usuarioId: string;
  estacionOrigenId: string | null;
  inicio: string;
  estado: 'EN_CURSO';
}

// En estación (US-7) no hay cobro en la respuesta; en zona libre (US-9) sí.
export interface PrestamoDevuelto {
  id: string;
  estado: 'FINALIZADO';
  minutos: number;
  excedido: boolean;
  inicio: string;
  fin: string;
  estacionDestinoId?: string;
  zonaDestinoId?: string;
  importeCent?: number;
  recargoCent?: number;
  totalCent?: number;
  bonoAplicado?: TipoBono | null;
}

export interface Reserva {
  id: string;
  vehiculoId: string;
  usuarioId: string;
  creadaEn: string;
  expiraEn: string;
  estado: 'ACTIVA';
}

export interface Cuenta {
  bloqueo: { hasta: string } | null;
  pagadoHoyCent: number;
}

export type TipoBono = 'BASICO' | 'PLUS';

export interface Bono {
  id: string;
  usuarioId: string;
  tipo: TipoBono;
  desde: string;
  hasta: string;
}

export const TIPOS_INCIDENCIA = ['FRENOS', 'PINCHAZO', 'BATERIA', 'LUCES', 'CADENA', 'OTRO'] as const;
export type TipoIncidencia = (typeof TIPOS_INCIDENCIA)[number];
export const ESTADOS_INCIDENCIA = ['ABIERTA', 'EN_REPARACION', 'RESUELTA'] as const;
export type EstadoIncidencia = (typeof ESTADOS_INCIDENCIA)[number];

export interface Incidencia {
  id: string;
  vehiculoId: string;
  usuarioId: string;
  tipo: TipoIncidencia;
  gravedad: 'GRAVE' | 'LEVE';
  descripcion: string;
  estado: EstadoIncidencia;
  creadaEn: string;
  resueltaEn: string | null;
}

export interface Panel {
  disponibilidadPct: number;
  disponibles: number;
  flotaOperativa: number;
  viajesHoy: number;
  ingresosHoyCent: number;
  incidenciasAbiertas: { total: number; grave: number; leve: number };
  topEstaciones: Array<{ estacionId: string; salidas: number }>;
  tareasAbiertas: number;
  tiempoMedioResolucionMin: number | null;
}

export type TipoTarea = 'REPONER' | 'RETIRAR' | 'RECOGER' | 'RECARGAR';

export interface Tarea {
  id: string;
  tipo: TipoTarea;
  estacionId: string | null;
  vehiculoId: string | null;
  cantidad: number | null;
  prioridad: 'ALTA' | 'MEDIA' | 'BAJA';
  estado: 'PENDIENTE' | 'ASIGNADA' | 'HECHA' | 'CANCELADA';
  asignadaA: string | null;
  creadaEn: string;
  hechaEn: string | null;
}

/** Datos para completar una tarea (US-28/29): REPONER { origenId, vehiculoIds }, RETIRAR { destinoId, vehiculoIds },
 * RECOGER { estacionId }, RECARGAR sin datos. */
export interface DatosCompletar {
  origenId?: string;
  destinoId?: string;
  vehiculoIds?: string[];
  estacionId?: string;
}

// ---------- Errores (ADR-004) ----------

/** Cuerpo de error de la API: siempre { code, message }. */
export interface ErrorApi {
  code: string;
  message: string;
}

export type Resultado<T> = { ok: true; datos: T } | { ok: false; error: ErrorApi };

/** Muestra el resultado de una acción en la zona de avisos: el texto de éxito o el error. */
export type Informar = <T>(r: Resultado<T>, exito: (datos: T) => string) => void;

// Códigos propios del cliente (no son de la API): sin red o respuesta sin { code, message }.
export const SIN_CONEXION = 'SIN_CONEXION';
export const RESPUESTA_INESPERADA = 'RESPUESTA_INESPERADA';

// La interfaz decide por `code`, nunca por el estado HTTP (ADR-004).
const PISTAS: Record<string, string> = {
  FUERA_DE_SERVICIO: 'El servicio funciona de 07:00 a 22:00 (hora de Madrid).',
  PRESTAMO_ACTIVO: 'Devuelve antes el préstamo en curso (sección «Mi préstamo»).',
  USUARIO_BLOQUEADO: 'Consulta hasta cuándo dura el bloqueo en «Mi cuenta».',
  BATERIA_INSUFICIENTE: 'Elige un patinete con al menos un 20 % de batería.',
  VEHICULO_NO_DISPONIBLE: 'Actualiza la lista: puede que otra persona lo haya cogido.',
  ESTACION_LLENA: 'Prueba con otra estación que tenga docks libres.',
  ESTACION_NO_OPERATIVA: 'Elige una estación activa.',
  ZONA_PROHIBIDA: 'Elige una zona de tipo libre.',
  DEVOLUCION_LIBRE_NO_PERMITIDA: 'Las bicis se devuelven siempre en una estación.',
  ROL_NO_AUTORIZADO: 'Cambia al usuario de demo con el rol adecuado.',
  SIN_CONEXION: '¿Está arrancada la API (npm run dev)?',
  RESPUESTA_INESPERADA: 'Puede que esta operación aún no exista en la API.',
};

export function pista(code: string): string | undefined {
  return PISTAS[code];
}

async function pedir<T>(metodo: 'GET' | 'POST' | 'PATCH', ruta: string, cuerpo?: object): Promise<Resultado<T>> {
  let res: Response;
  try {
    res = await fetch(ruta, {
      method: metodo,
      headers: cuerpo ? { 'Content-Type': 'application/json' } : undefined,
      body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });
  } catch {
    return { ok: false, error: { code: SIN_CONEXION, message: 'No se ha podido contactar con la API' } };
  }
  const datos: unknown = await res.json().catch(() => null);
  if (res.ok) return { ok: true, datos: datos as T };
  if (esErrorApi(datos)) return { ok: false, error: { code: datos.code, message: datos.message } };
  // Sin { code, message }: p. ej. el 404 de Express para una ruta que aún no existe.
  return {
    ok: false,
    error: { code: RESPUESTA_INESPERADA, message: `La API ha respondido HTTP ${res.status} sin un error { code, message }` },
  };
}

function esErrorApi(x: unknown): x is ErrorApi {
  return typeof x === 'object' && x !== null && typeof (x as ErrorApi).code === 'string' && typeof (x as ErrorApi).message === 'string';
}

const id = encodeURIComponent;

/** Query string con los parámetros definidos (los vacíos no se envían). */
function query(params: Record<string, string | number | boolean | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== '') q.set(k, String(v));
  const texto = q.toString();
  return texto ? `?${texto}` : '';
}

export interface FiltrosVehiculos {
  tipo?: TipoVehiculo;
  estacionId?: string;
  soloDisponibles?: boolean;
  bateriaMin?: number;
  estado?: EstadoVehiculo;
}

export const api = {
  // E1
  estaciones: () => pedir<Estacion[]>('GET', '/api/estaciones'),
  ficha: (estacionId: string) => pedir<FichaEstacion>('GET', `/api/estaciones/${id(estacionId)}`),
  vehiculos: (f: FiltrosVehiculos) => pedir<Vehiculo[]>('GET', `/api/vehiculos${query({ ...f })}`),
  zonas: () => pedir<Zona[]>('GET', '/api/zonas'),
  // E2
  reservar: (vehiculoId: string, usuarioId: string) =>
    pedir<Reserva>('POST', `/api/vehiculos/${id(vehiculoId)}/reservar`, { usuarioId }),
  desbloquear: (vehiculoId: string, usuarioId: string) =>
    pedir<{ prestamo: Prestamo }>('POST', `/api/vehiculos/${id(vehiculoId)}/desbloquear`, { usuarioId }),
  devolver: (prestamoId: string, usuarioId: string, destino: { estacionId: string } | { zonaId: string }) =>
    pedir<{ prestamo: PrestamoDevuelto }>('POST', `/api/prestamos/${id(prestamoId)}/devolver`, { usuarioId, ...destino }),
  mantenimiento: () =>
    pedir<{ reservasCaducadas: number; prestamosExcedidos: number }>('POST', '/api/mantenimiento/ejecutar'),
  // E3
  cuenta: (usuarioId: string) => pedir<Cuenta>('GET', `/api/usuarios/${id(usuarioId)}/cuenta${query({ usuarioId })}`),
  contratarBono: (usuarioId: string, tipo: TipoBono, desde: string) =>
    pedir<{ bono: Bono }>('POST', `/api/usuarios/${id(usuarioId)}/bonos`, { usuarioId, tipo, desde }),
  // E4
  reportarIncidencia: (vehiculoId: string, usuarioId: string, tipo: TipoIncidencia, descripcion: string) =>
    pedir<{ incidencia: Incidencia }>('POST', `/api/vehiculos/${id(vehiculoId)}/incidencias`, { usuarioId, tipo, descripcion }),
  incidencias: (usuarioId: string, estado?: EstadoIncidencia) =>
    pedir<Incidencia[]>('GET', `/api/incidencias${query({ usuarioId, estado })}`),
  cambiarEstadoIncidencia: (incidenciaId: string, usuarioId: string, estado: EstadoIncidencia) =>
    pedir<{ incidencia: Incidencia }>('PATCH', `/api/incidencias/${id(incidenciaId)}`, { usuarioId, estado }),
  panel: (usuarioId: string) => pedir<Panel>('GET', `/api/panel${query({ usuarioId })}`),
  // CR1
  recoger: (vehiculoId: string, usuarioId: string, estacionId: string) =>
    pedir<{ id: string; estado: EstadoVehiculo; estacionId: string; zonaId: null }>(
      'POST',
      `/api/vehiculos/${id(vehiculoId)}/recoger`,
      { usuarioId, estacionId },
    ),
  // CR2
  rebalanceo: () => pedir<{ ejecutado: boolean; creadas: number; canceladas: number }>('POST', '/api/rebalanceo'),
  tareas: (usuarioId: string) => pedir<Tarea[]>('GET', `/api/tareas${query({ usuarioId })}`),
  tomarTarea: (tareaId: string, usuarioId: string) =>
    pedir<{ tarea: Tarea }>('POST', `/api/tareas/${id(tareaId)}/tomar`, { usuarioId }),
  completarTarea: (tareaId: string, usuarioId: string, datos: DatosCompletar) =>
    pedir<{ tarea: Tarea }>('POST', `/api/tareas/${id(tareaId)}/completar`, { usuarioId, ...datos }),
};
