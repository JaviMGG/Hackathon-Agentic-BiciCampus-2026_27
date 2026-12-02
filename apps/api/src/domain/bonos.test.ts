import { describe, it, expect } from 'vitest';
import { bonoVigente, contratarBono, type Bono, type ResultadoContratar, type TipoBono } from './bonos.js';

// Reloj: martes 1-dic-2026 09:10 Europe/Madrid.
const AHORA = new Date('2026-12-01T08:10:00Z');

// u2 tiene BONO_PLUS del 15-nov al 14-dic.
const BONOS_U2: Bono[] = [{ tipo: 'PLUS', desde: '2026-11-15', hasta: '2026-12-14' }];

describe('dominio: bonos (E3 R2, R6, R7, tabla de ejemplos)', () => {
  it('[E3 ejemplo] bono vigente: u2 con PLUS del 15-nov al 14-dic → PLUS', () => {
    expect(bonoVigente(BONOS_U2, AHORA)).toBe('PLUS');
  });

  it.each<[string, Bono[], { tipo: TipoBono; desde: string }, ResultadoContratar]>([
    [
      '[E3 ejemplo] bono pasado: PLUS desde 30-nov → FECHA_NO_PERMITIDA',
      [],
      { tipo: 'PLUS', desde: '2026-11-30' },
      { ok: false, code: 'FECHA_NO_PERMITIDA' },
    ],
    [
      '[E3 ejemplo] bono solapado: BASICO desde 10-dic con PLUS hasta 14-dic → BONO_YA_ACTIVO',
      BONOS_U2,
      { tipo: 'BASICO', desde: '2026-12-10' },
      { ok: false, code: 'BONO_YA_ACTIVO' },
    ],
    [
      '[E3 ejemplo] bono ok: PLUS desde 1-dic → hasta 30-dic',
      [],
      { tipo: 'PLUS', desde: '2026-12-01' },
      { ok: true, bono: { tipo: 'PLUS', desde: '2026-12-01', hasta: '2026-12-30' } },
    ],
  ])('%s', (_, bonos, peticion, esperado) => {
    expect(contratarBono(bonos, peticion, AHORA)).toEqual(esperado);
  });
});
