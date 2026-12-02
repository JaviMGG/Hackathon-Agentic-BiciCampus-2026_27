import { describe, it, expect } from 'vitest';
import { calcularImporte, calcularTotal, esExcedido, minutosFacturables, type EntradaTarifa } from './tarifas.js';
import { bonoVigente, type Bono } from './bonos.js';

// Tabla de ejemplos de E3 (reloj: martes 1-dic-2026 09:10 Europe/Madrid).
// Importes en céntimos: 0 € = 0, 0,50 € = 50.
describe('dominio: tarifas (E3, tabla de ejemplos)', () => {
  it.each<[string, EntradaTarifa, number]>([
    ['[E3 ejemplo] bici gratis: 30 min', { tipo: 'BICI', minutos: 30 }, 0],
    ['[E3 ejemplo] bici primer bloque: 31 min', { tipo: 'BICI', minutos: 31 }, 50],
    ['[E3 ejemplo] bici bloques: 46 min = 2 bloques', { tipo: 'BICI', minutos: 46 }, 100],
    ['[E3 ejemplo] patinete 10 min: 0,50 + 1,50', { tipo: 'PATINETE', minutos: 10 }, 200],
    ['[E3 ejemplo] bono PLUS bici 90 min: 60 gratis + 2 bloques', { tipo: 'BICI', minutos: 90, bono: 'PLUS' }, 100],
    ['[E3 ejemplo] bono PLUS patinete 10 min: 50 %', { tipo: 'PATINETE', minutos: 10, bono: 'PLUS' }, 100],
    ['[E3 ejemplo] tope: ya pagó 5,00 €, patinete 10 min cobra 1,00 €', { tipo: 'PATINETE', minutos: 10, pagadoHoyCent: 500 }, 100],
  ])('%s', (_, entrada, esperado) => {
    expect(calcularImporte(entrada).importeCent).toBe(esperado);
  });

  it('[E3 ejemplo] segundos: 30 min 01 s cuentan como 31 min → 0,50 €', () => {
    const minutos = minutosFacturables(30 * 60_000 + 1_000);

    expect(minutos).toBe(31);
    expect(calcularImporte({ tipo: 'BICI', minutos }).importeCent).toBe(50);
  });

  it('[E3 ejemplo] bono caducado no aplica: BASICO del 1 al 30-nov, hoy 1-dic → 60 min = 1,00 €', () => {
    const ahora = new Date('2026-12-01T08:10:00Z');
    const bonos: Bono[] = [{ tipo: 'BASICO', desde: '2026-11-01', hasta: '2026-11-30' }];
    const bono = bonoVigente(bonos, ahora);

    expect(bono).toBeNull();
    expect(calcularImporte({ tipo: 'BICI', minutos: 60, bono }).importeCent).toBe(100);
  });

  it('[E3 ejemplo] recargo: bici 4 h 20 min excedido → tope 6,00 € + 5,00 € = 11,00 €', () => {
    const duracionMs = (4 * 60 + 20) * 60_000;
    const total = calcularTotal({
      tipo: 'BICI',
      minutos: minutosFacturables(duracionMs),
      excedido: esExcedido(duracionMs),
    });

    expect(total).toEqual({ importeCent: 600, recargoCent: 500, totalCent: 1100 });
  });
});
