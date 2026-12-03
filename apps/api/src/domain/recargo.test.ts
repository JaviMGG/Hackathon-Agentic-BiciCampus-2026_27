// Tests de US-13 (E3 R4): recargo por exceso al devolver. Reloj inyectado, sin Date.now().
import { describe, it, expect } from 'vitest';
import { cobrarPrestamo } from './cobro.js';

// Madrid es UTC+1 en diciembre. Offset explícito para no depender de la zona del sistema.
const madrid = (iso: string) => new Date(`${iso}+01:00`);
const INICIO = madrid('2026-12-01T09:10:00'); // reloj del ejemplo: martes 1-dic-2026, 09:10

describe('E3 R4 · recargo por exceso', () => {
  it('[US-13] CA1 préstamo de 4 h 20 min excedido suma 5,00 € de recargo', () => {
    const r = cobrarPrestamo({ tipo: 'BICI', inicio: INICIO, fin: madrid('2026-12-01T13:30:00'), bonos: [], pagadoHoyCent: 0 });
    expect(r).toMatchObject({ excedido: true, importeCent: 600, recargoCent: 500, totalCent: 1100 });
  });

  it('[US-13] CA2 préstamo de exactamente 4 h 00 min no está excedido', () => {
    const r = cobrarPrestamo({ tipo: 'BICI', inicio: INICIO, fin: madrid('2026-12-01T13:10:00'), bonos: [], pagadoHoyCent: 0 });
    expect(r).toMatchObject({ excedido: false, importeCent: 600, recargoCent: 0, totalCent: 600 });
  });

  it('[US-13] CA3 préstamo de 4 h 01 min está excedido', () => {
    const r = cobrarPrestamo({ tipo: 'BICI', inicio: INICIO, fin: madrid('2026-12-01T13:11:00'), bonos: [], pagadoHoyCent: 0 });
    expect(r).toMatchObject({ excedido: true, importeCent: 600, recargoCent: 500, totalCent: 1100 });
  });

  it('[US-13] CA4 el recargo no cuenta para el tope diario', () => {
    const r = cobrarPrestamo({ tipo: 'BICI', inicio: INICIO, fin: madrid('2026-12-01T13:30:00'), bonos: [], pagadoHoyCent: 600 });
    expect(r).toMatchObject({ excedido: true, importeCent: 0, recargoCent: 500, totalCent: 500 });
  });
});
