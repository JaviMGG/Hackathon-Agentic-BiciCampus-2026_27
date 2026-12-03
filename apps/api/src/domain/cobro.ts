// Cobro de un préstamo al devolverlo (US-12, E3 R1–R3). Funciones puras: el reloj no se lee aquí.
// Compone la tarifa de tarifas.ts, el bono vigente de bonos.ts y el recargo por exceso (US-13, E3 R4).
import { calcularTotal, esExcedido, minutosFacturables, type TipoVehiculo } from './tarifas.js';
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
  /** E2 R12: el préstamo duró más de 4 h (exactamente 4 h 00 min no cuenta). */
  excedido: boolean;
}

/**
 * Cobro del préstamo al devolverlo. Primero tarifa, bono y tope diario (US-12); el recargo por exceso
 * se suma al final y no cuenta para el tope (E3 R4), porque pagadoEnDia solo suma importeCent.
 */
export function cobrarPrestamo(e: CobroPrestamoEntrada): CobroPrestamo {
  const duracionMs = e.fin.getTime() - e.inicio.getTime();
  const bono = bonoVigente(e.bonos, e.inicio);
  const excedido = esExcedido(duracionMs);
  const { importeCent, recargoCent, totalCent } = calcularTotal({
    tipo: e.tipo,
    minutos: minutosFacturables(duracionMs),
    bono,
    pagadoHoyCent: e.pagadoHoyCent,
    excedido,
  });
  return { importeCent, recargoCent, totalCent, bonoAplicado: bono, excedido };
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
