// Cobro de un préstamo al devolverlo (US-12, E3 R1–R3). Funciones puras: el reloj no se lee aquí.
// Compone la tarifa de tarifas.ts y el bono vigente de bonos.ts. El recargo por exceso es de US-13;
// aquí solo el de devolución libre (CR1 C5).
import { calcularImporte, minutosFacturables, type TipoVehiculo } from './tarifas.js';
import { bonoVigente, fechaMadrid, type Bono, type TipoBono } from './bonos.js';

export interface CobroPrestamoEntrada {
  tipo: TipoVehiculo;
  /** Inicio del préstamo: el bono que cuenta es el vigente en este instante (E3 R2). */
  inicio: Date;
  /** Devolución: la duración facturable sale de aquí (E2 R10). */
  fin: Date;
  bonos: Bono[];
  /** Lo ya cobrado en tarifas el día natural de la devolución (E3 R3). */
  pagadoHoyCent: number;
  /** CR1 C5: el vehículo se dejó en una zona de devolución libre, no en una estación. */
  devolucionLibre?: boolean;
}

/** CR1 C5: recargo fijo por devolución libre. Va aparte de la tarifa: ni el bono ni el tope diario lo tocan. */
export const RECARGO_DEVOLUCION_LIBRE_CENT = 100;

export interface CobroPrestamo {
  importeCent: number;
  recargoCent: number;
  totalCent: number;
  bonoAplicado: TipoBono | null;
}

/** Importe del préstamo al devolverlo, más el recargo de devolución libre si aplica (CR1 C5). */
export function cobrarPrestamo(e: CobroPrestamoEntrada): CobroPrestamo {
  const duracionMs = e.fin.getTime() - e.inicio.getTime();
  const bono = bonoVigente(e.bonos, e.inicio);
  const { importeCent } = calcularImporte({
    tipo: e.tipo,
    minutos: minutosFacturables(duracionMs),
    bono,
    pagadoHoyCent: e.pagadoHoyCent,
  });
  const recargoCent = e.devolucionLibre ? RECARGO_DEVOLUCION_LIBRE_CENT : 0;
  return { importeCent, recargoCent, totalCent: importeCent + recargoCent, bonoAplicado: bono };
}

export interface CobroRegistrado {
  fin: Date;
  importeCent: number;
}

/** Suma lo cobrado en tarifas (sin recargos: CR1 C5, E3 R3) cuyo fin cae en el mismo día natural (Europe/Madrid) que `dia`. */
export function pagadoEnDia(cobros: CobroRegistrado[], dia: Date): number {
  const diaMadrid = fechaMadrid(dia);
  return cobros
    .filter((c) => fechaMadrid(c.fin) === diaMadrid)
    .reduce((suma, c) => suma + c.importeCent, 0);
}
