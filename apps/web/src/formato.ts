// Formato de importes, fechas y etiquetas para mostrar. La API trabaja en céntimos y en ISO 8601 UTC.

const EUROS = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });

/** Céntimos (enteros) → euros con coma decimal: 150 → «1,50 €». */
export function euros(cent: number): string {
  return EUROS.format(cent / 100);
}

const FECHA_HORA = new Intl.DateTimeFormat('es-ES', {
  timeZone: 'Europe/Madrid',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Instante ISO → fecha y hora de Madrid: «01/12/2026, 10:10». */
export function fechaHora(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : FECHA_HORA.format(d);
}

/** Día natural «YYYY-MM-DD» → «DD/MM/YYYY», sin pasar por Date (no hay zona que convertir). */
export function dia(yyyyMmDd: string): string {
  const [a, m, d] = yyyyMmDd.split('-');
  return a && m && d ? `${d}/${m}/${a}` : yyyyMmDd;
}

const DIA_ISO = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Hoy en Madrid como «YYYY-MM-DD» (valor por defecto del formulario de bono). */
export function hoyMadrid(ahora: Date = new Date()): string {
  return DIA_ISO.format(ahora);
}

export function bateria(pct: number | null): string {
  return pct === null ? '—' : `${pct} %`;
}

// Textos en castellano de los valores que devuelve la API.
const ETIQUETAS: Record<string, string> = {
  BICI: 'Bici',
  PATINETE: 'Patinete',
  DISPONIBLE: 'Disponible',
  RESERVADO: 'Reservado',
  EN_USO: 'En uso',
  AVERIADO: 'Averiado',
  FUERA_DE_ESTACION: 'Fuera de estación',
  VACIA: 'Vacía',
  LLENA: 'Llena',
  NORMAL: 'Normal',
  LIBRE: 'Libre',
  PROHIBIDA: 'Prohibida',
  BASICO: 'Bono básico',
  PLUS: 'Bono plus',
  FRENOS: 'Frenos',
  PINCHAZO: 'Pinchazo',
  BATERIA: 'Batería',
  LUCES: 'Luces',
  CADENA: 'Cadena',
  OTRO: 'Otro',
  GRAVE: 'Grave',
  LEVE: 'Leve',
  ABIERTA: 'Abierta',
  EN_REPARACION: 'En reparación',
  RESUELTA: 'Resuelta',
  REPONER: 'Reponer',
  RETIRAR: 'Retirar',
  RECOGER: 'Recoger',
  RECARGAR: 'Recargar',
  ALTA: 'Alta',
  MEDIA: 'Media',
  BAJA: 'Baja',
  PENDIENTE: 'Pendiente',
  ASIGNADA: 'Asignada',
  HECHA: 'Hecha',
  CANCELADA: 'Cancelada',
  USUARIO: 'Usuario',
  OPERARIO: 'Operario',
  GESTOR: 'Gestor',
};

export function etiqueta(valor: string): string {
  return ETIQUETAS[valor] ?? valor;
}

const PORCENTAJE = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });

/** 87.5 → «87,5 %». */
export function porcentaje(valor: number): string {
  return `${PORCENTAJE.format(valor)} %`;
}

/** Nombre de una estación a partir de su id (o el id si no está en la lista). */
export function nombreEstacion(estaciones: Array<{ id: string; nombre: string }> | null, id: string | null): string {
  if (id === null) return '—';
  return estaciones?.find((e) => e.id === id)?.nombre ?? id;
}
