// Reglas puras de bonos (E3 R2, R6, R7). La hora llega como parámetro `now: Date`; nada de Date.now().
// Las fechas de bono son días naturales YYYY-MM-DD en Europe/Madrid, ambos extremos incluidos.

export type TipoBono = 'BASICO' | 'PLUS';

export interface Bono {
  tipo: TipoBono;
  desde: string;
  hasta: string;
}

export type ResultadoContratar =
  | { ok: true; bono: Bono }
  | { ok: false; code: 'FECHA_NO_PERMITIDA' | 'BONO_YA_ACTIVO' };

/** E3 R6: `hasta = desde + 29 días`, es decir, 30 días en total. */
const DIAS_EXTRA_BONO = 29;

/** ADR-014: `desde` puede ser, como máximo, 60 días después de hoy (Europe/Madrid). */
export const HORIZONTE_BONO_DIAS = 60;

const formatoDia = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/** Día natural de `instante` en Europe/Madrid, como YYYY-MM-DD. */
export function fechaMadrid(instante: Date): string {
  return formatoDia.format(instante);
}

function sumarDias(fecha: string, dias: number): string {
  const d = new Date(`${fecha}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** E3 R2: el bono vigente en `instante` (desde ≤ hoy ≤ hasta), o null. */
export function bonoVigente(bonos: Bono[], instante: Date): TipoBono | null {
  const hoy = fechaMadrid(instante);
  const bono = bonos.find((b) => b.desde <= hoy && hoy <= b.hasta);
  return bono ? bono.tipo : null;
}

/** E3 R8: solo el propio usuario contrata su bono y consulta su cuenta. */
export function esTitular(solicitanteId: string, titularId: string): boolean {
  return solicitanteId === titularId;
}

/**
 * E3 R6 y R7. Primero se comprueba la fecha (FECHA_NO_PERMITIDA: anterior a hoy o más allá del horizonte de
 * ADR-014) y después el solapamiento
 * con cualquier bono existente, vigente o no (BONO_YA_ACTIVO).
 */
export function contratarBono(
  bonos: Bono[],
  peticion: { tipo: TipoBono; desde: string },
  now: Date,
): ResultadoContratar {
  const hoy = fechaMadrid(now);
  if (peticion.desde < hoy || peticion.desde > sumarDias(hoy, HORIZONTE_BONO_DIAS)) {
    return { ok: false, code: 'FECHA_NO_PERMITIDA' };
  }
  const bono: Bono = {
    tipo: peticion.tipo,
    desde: peticion.desde,
    hasta: sumarDias(peticion.desde, DIAS_EXTRA_BONO),
  };
  const solapa = bonos.some((b) => bono.desde <= b.hasta && b.desde <= bono.hasta);
  if (solapa) return { ok: false, code: 'BONO_YA_ACTIVO' };
  return { ok: true, bono };
}
