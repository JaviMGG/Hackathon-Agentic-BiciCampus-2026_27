// Cobro de un préstamo al devolverlo (US-12, E3 R1–R3). Funciones puras: el reloj no se lee aquí.
// Compone la tarifa de tarifas.ts y el bono vigente de bonos.ts. El recargo por exceso es de US-13.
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
}

export interface CobroPrestamo {
  importeCent: number;
  recargoCent: number;
  totalCent: number;
  bonoAplicado: TipoBono | null;
}

/** Importe del préstamo al devolverlo. Sin recargo: lo calcula US-13. */
export function cobrarPrestamo(e: CobroPrestamoEntrada): CobroPrestamo {
  const duracionMs = e.fin.getTime() - e.inicio.getTime();
  const bono = bonoVigente(e.bonos, e.inicio);
  const { importeCent } = calcularImporte({
    tipo: e.tipo,
    minutos: minutosFacturables(duracionMs),
    bono,
    pagadoHoyCent: e.pagadoHoyCent,
  });
  return { importeCent, recargoCent: 0, totalCent: importeCent, bonoAplicado: bono };
}

export interface CobroRegistrado {
  fin: Date;
  importeCent: number;
}

/** Suma lo cobrado en tarifas cuyo fin cae en el mismo día natural (Europe/Madrid) que `dia`. */
export function pagadoEnDia(cobros: CobroRegistrado[], dia: Date): number {
  const diaMadrid = fechaMadrid(dia);
  return cobros
    .filter((c) => fechaMadrid(c.fin) === diaMadrid)
    .reduce((suma, c) => suma + c.importeCent, 0);
}
