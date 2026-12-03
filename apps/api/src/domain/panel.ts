// Panel de flota del GESTOR (E4.Panel y CR2 W11). Puro: los datos y la hora llegan como parámetros (ADR-007).
import { fechaMadrid } from './bonos.js';
import type { Rol } from './incidencias.js';

/** Ventana de «los últimos 7 días»: desde `now − 7 días` hasta `now`, ambos incluidos. */
export const VENTANA_7_DIAS_MS = 7 * 24 * 60 * 60 * 1000;
const MS_POR_MINUTO = 60_000;

export interface DatosPanel {
  vehiculos: Array<{ estado: string }>;
  prestamos: Array<{
    estado: string;
    estacionOrigenId: string | null;
    inicio: string | null;
    fin: string | null;
    importeCent: number | null;
    recargoCent: number | null;
  }>;
  incidencias: Array<{ estado: string; gravedad: string }>;
  tareas: Array<{ estado: string; creadaEn: string; hechaEn: string | null }>;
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

/** E4.Panel: solo el GESTOR ve el panel. */
export function puedeVerPanel(rol: Rol): boolean {
  return rol === 'GESTOR';
}

/** Disponibilidad = DISPONIBLE ÷ (vehículos − AVERIADO) × 100, con un decimal. */
export function disponibilidad(vehiculos: DatosPanel['vehiculos']) {
  const disponibles = vehiculos.filter((v) => v.estado === 'DISPONIBLE').length;
  const flotaOperativa = vehiculos.filter((v) => v.estado !== 'AVERIADO').length;
  // Con enteros (‰ redondeado) para no arrastrar error de coma flotante: 78/79 → 987 → 98,7.
  const disponibilidadPct = flotaOperativa === 0 ? 0 : Math.round((disponibles * 1000) / flotaOperativa) / 10;
  return { disponibilidadPct, disponibles, flotaOperativa };
}

function enVentana(instante: string | null, now: Date): boolean {
  if (!instante) return false;
  const t = new Date(instante).getTime();
  return t <= now.getTime() && t >= now.getTime() - VENTANA_7_DIAS_MS;
}

function esHoy(instante: string | null, hoy: string): boolean {
  return instante !== null && fechaMadrid(new Date(instante)) === hoy;
}

/** Top 3 de estaciones por salidas (estación de origen) en los últimos 7 días; empate por id de estación. */
export function topEstaciones(prestamos: DatosPanel['prestamos'], now: Date): Panel['topEstaciones'] {
  const salidas = new Map<string, number>();
  for (const p of prestamos) {
    if (p.estacionOrigenId && enVentana(p.inicio, now)) {
      salidas.set(p.estacionOrigenId, (salidas.get(p.estacionOrigenId) ?? 0) + 1);
    }
  }
  return [...salidas]
    .map(([estacionId, n]) => ({ estacionId, salidas: n }))
    .sort((a, b) => b.salidas - a.salidas || a.estacionId.localeCompare(b.estacionId))
    .slice(0, 3);
}

/** CR2 W11: media de `hechaEn − creadaEn` de las tareas HECHA en los últimos 7 días, en minutos hacia arriba. */
export function tiempoMedioResolucionMin(tareas: DatosPanel['tareas'], now: Date): number | null {
  const hechas = tareas.filter((t) => t.estado === 'HECHA' && enVentana(t.hechaEn, now));
  if (hechas.length === 0) return null;
  const totalMs = hechas.reduce(
    (suma, t) => suma + (new Date(t.hechaEn as string).getTime() - new Date(t.creadaEn).getTime()),
    0,
  );
  return Math.ceil(totalMs / (hechas.length * MS_POR_MINUTO));
}

export function calcularPanel(datos: DatosPanel, now: Date): Panel {
  const hoy = fechaMadrid(now);
  const abiertas = datos.incidencias.filter((i) => i.estado === 'ABIERTA' || i.estado === 'EN_REPARACION');
  const grave = abiertas.filter((i) => i.gravedad === 'GRAVE').length;

  return {
    ...disponibilidad(datos.vehiculos),
    // Viajes de hoy: préstamos iniciados en el día natural de `now` (Europe/Madrid), en curso o ya cerrados.
    viajesHoy: datos.prestamos.filter((p) => esHoy(p.inicio, hoy)).length,
    // Ingresos de hoy: importe + recargo, en céntimos, de los préstamos FINALIZADO con fin hoy.
    ingresosHoyCent: datos.prestamos
      .filter((p) => p.estado === 'FINALIZADO' && esHoy(p.fin, hoy))
      .reduce((suma, p) => suma + (p.importeCent ?? 0) + (p.recargoCent ?? 0), 0),
    incidenciasAbiertas: { total: abiertas.length, grave, leve: abiertas.length - grave },
    topEstaciones: topEstaciones(datos.prestamos, now),
    tareasAbiertas: datos.tareas.filter((t) => t.estado === 'PENDIENTE' || t.estado === 'ASIGNADA').length,
    tiempoMedioResolucionMin: tiempoMedioResolucionMin(datos.tareas, now),
  };
}
