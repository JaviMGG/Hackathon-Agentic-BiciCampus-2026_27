// Tests de US-12 (E3 R1–R3): importe del préstamo al devolver. Reloj inyectado, sin Date.now().
import { describe, it, expect } from 'vitest';
import { cobrarPrestamo, pagadoEnDia } from './cobro.js';

// Madrid es UTC+1 en diciembre. Offset explícito para no depender de la zona del sistema.
const madrid = (iso: string) => new Date(`${iso}+01:00`);
const INICIO = madrid('2026-12-01T09:10:00');
const minutos = (n: number, segundos = 0) => new Date(INICIO.getTime() + (n * 60 + segundos) * 1000);

describe('E3 R1 · importe según tarifa al devolver', () => {
  it('[US-12] CA1 Bici de 30 minutos no paga', () => {
    const r = cobrarPrestamo({ tipo: 'BICI', inicio: INICIO, fin: minutos(30), bonos: [], pagadoHoyCent: 0 });
    expect(r).toMatchObject({ importeCent: 0, recargoCent: 0, totalCent: 0 });
  });

  it('[US-12] CA2 Bici de 30 min 01 s cobra el primer bloque', () => {
    const r = cobrarPrestamo({ tipo: 'BICI', inicio: INICIO, fin: minutos(30, 1), bonos: [], pagadoHoyCent: 0 });
    expect(r.importeCent).toBe(50);
  });

  it('[US-12] CA3 Bici de 31 minutos cobra 0,50 €', () => {
    const r = cobrarPrestamo({ tipo: 'BICI', inicio: INICIO, fin: minutos(31), bonos: [], pagadoHoyCent: 0 });
    expect(r.importeCent).toBe(50);
  });

  it('[US-12] CA4 Bici de 46 minutos cobra dos bloques', () => {
    const r = cobrarPrestamo({ tipo: 'BICI', inicio: INICIO, fin: minutos(46), bonos: [], pagadoHoyCent: 0 });
    expect(r.importeCent).toBe(100);
  });

  it('[US-12] CA5 Patinete de 10 minutos cobra desbloqueo y minutos', () => {
    const r = cobrarPrestamo({ tipo: 'PATINETE', inicio: INICIO, fin: minutos(10), bonos: [], pagadoHoyCent: 0 });
    expect(r.importeCent).toBe(200);
  });
});

describe('E3 R2 · bono vigente al inicio', () => {
  it('[US-12] CA6 BONO_PLUS vigente al inicio da 60 minutos gratis en bici', () => {
    const bonos = [{ tipo: 'PLUS' as const, desde: '2026-11-15', hasta: '2026-12-14' }];
    const r = cobrarPrestamo({ tipo: 'BICI', inicio: INICIO, fin: minutos(90), bonos, pagadoHoyCent: 0 });
    expect(r).toMatchObject({ importeCent: 100, bonoAplicado: 'PLUS' });
  });

  it('[US-12] CA7 BONO_PLUS descuenta el 50 % en patinete', () => {
    const bonos = [{ tipo: 'PLUS' as const, desde: '2026-11-15', hasta: '2026-12-14' }];
    const r = cobrarPrestamo({ tipo: 'PATINETE', inicio: INICIO, fin: minutos(10), bonos, pagadoHoyCent: 0 });
    expect(r).toMatchObject({ importeCent: 100, bonoAplicado: 'PLUS' });
  });

  it('[US-12] CA8 Bono caducado no se aplica', () => {
    const bonos = [{ tipo: 'BASICO' as const, desde: '2026-11-01', hasta: '2026-11-30' }];
    const r = cobrarPrestamo({ tipo: 'BICI', inicio: INICIO, fin: minutos(60), bonos, pagadoHoyCent: 0 });
    expect(r).toMatchObject({ importeCent: 100, bonoAplicado: null });
  });

  it('[US-12] CA9 El bono vigente al inicio se aplica aunque caduque antes de la devolución', () => {
    const inicio = madrid('2026-12-14T23:30:00');
    const fin = madrid('2026-12-15T00:45:00'); // 75 min
    const bonos = [{ tipo: 'PLUS' as const, desde: '2026-11-15', hasta: '2026-12-14' }];
    const r = cobrarPrestamo({ tipo: 'BICI', inicio, fin, bonos, pagadoHoyCent: 0 });
    expect(r).toMatchObject({ importeCent: 50, bonoAplicado: 'PLUS' });
  });
});

describe('E3 R3 · tope diario de 6,00 €', () => {
  it('[US-12] CA10 El importe se limita a lo que falta para 6,00 €', () => {
    const r = cobrarPrestamo({ tipo: 'PATINETE', inicio: INICIO, fin: minutos(10), bonos: [], pagadoHoyCent: 500 });
    expect(r.importeCent).toBe(100);
  });

  it('[US-12] CA11 Con el tope diario ya alcanzado el viaje cobra 0 €', () => {
    const r = cobrarPrestamo({ tipo: 'PATINETE', inicio: INICIO, fin: minutos(10), bonos: [], pagadoHoyCent: 600 });
    expect(r.importeCent).toBe(0);
  });

  it('[US-12] CA12 El tope se cuenta por el día de la devolución', () => {
    const inicio = madrid('2026-11-30T23:30:00');
    const fin = madrid('2026-12-01T00:40:00'); // 70 min, devolución el 1-dic
    const cobrosPrevios = [{ fin: madrid('2026-11-30T18:00:00'), importeCent: 600 }];
    const pagadoHoy = pagadoEnDia(cobrosPrevios, fin);
    expect(pagadoHoy).toBe(0); // los pagos del 30-nov no cuentan para el 1-dic
    const r = cobrarPrestamo({ tipo: 'BICI', inicio, fin, bonos: [], pagadoHoyCent: pagadoHoy });
    expect(r.importeCent).toBe(150);
  });

  it('[US-12] CA13 Los pagos del mismo día de la devolución sí cuentan (derivado de E3 R3, sin ejemplo en la épica)', () => {
    const cobros = [
      { fin: madrid('2026-12-01T08:00:00'), importeCent: 500 },
      { fin: madrid('2026-11-30T18:00:00'), importeCent: 600 },
    ];
    expect(pagadoEnDia(cobros, madrid('2026-12-01T09:00:00'))).toBe(500);
  });
});

describe('CR1 C5 · recargo de devolución libre', () => {
  const bonosPlus = [{ tipo: 'PLUS' as const, desde: '2026-11-15', hasta: '2026-12-14' }];
  const libre = (bonos: typeof bonosPlus, pagadoHoyCent: number) =>
    cobrarPrestamo({
      tipo: 'PATINETE',
      inicio: INICIO,
      fin: minutos(10),
      bonos,
      pagadoHoyCent,
      devolucionLibre: true,
    });

  it('[US-12] CA14 Devolución libre sin bono añade 1,00 € de recargo (CR1 C5)', () => {
    expect(libre([], 0)).toMatchObject({ importeCent: 200, recargoCent: 100, totalCent: 300 });
  });

  it('[US-12] CA15 El recargo de devolución libre no se descuenta con el bono (CR1 C5)', () => {
    expect(libre(bonosPlus, 0)).toMatchObject({ importeCent: 100, recargoCent: 100, totalCent: 200 });
  });

  it('[US-12] CA16 El recargo se cobra aunque el tope diario esté alcanzado (CR1 C5, E3 R3)', () => {
    expect(libre([], 600)).toMatchObject({ importeCent: 0, recargoCent: 100, totalCent: 100 });
  });

  it('[US-12] CA17 El recargo no cuenta para el tope diario (CR1 C5, E3 R3)', () => {
    expect(libre([], 500)).toMatchObject({ importeCent: 100, recargoCent: 100, totalCent: 200 });
  });
});
