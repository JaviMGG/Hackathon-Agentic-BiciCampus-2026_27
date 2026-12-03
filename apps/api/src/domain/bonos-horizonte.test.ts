import { describe, expect, it } from 'vitest';
import { contratarBono, HORIZONTE_BONO_DIAS } from './bonos.js';

// ADR-014 (auditoría de seguridad E3 #1): `desde` como máximo 60 días después de hoy en Europe/Madrid.
// Reloj: martes 1-dic-2026 09:10 Madrid → hoy + 60 = 30-ene-2027.
const AHORA = new Date('2026-12-01T08:10:00Z');

describe('[ADR-014] horizonte de contratación de bonos', () => {
  it('el horizonte es de 60 días', () => {
    expect(HORIZONTE_BONO_DIAS).toBe(60);
  });

  it('desde hoy + 60 días (30-ene-2027) se acepta (valor límite)', () => {
    expect(contratarBono([], { tipo: 'BASICO', desde: '2027-01-30' }, AHORA)).toEqual({
      ok: true,
      bono: { tipo: 'BASICO', desde: '2027-01-30', hasta: '2027-02-28' },
    });
  });

  it('desde hoy + 61 días (31-ene-2027) → FECHA_NO_PERMITIDA', () => {
    expect(contratarBono([], { tipo: 'BASICO', desde: '2027-01-31' }, AHORA)).toEqual({
      ok: false,
      code: 'FECHA_NO_PERMITIDA',
    });
  });

  it('desde 9999-12-31 → FECHA_NO_PERMITIDA', () => {
    expect(contratarBono([], { tipo: 'PLUS', desde: '9999-12-31' }, AHORA)).toEqual({
      ok: false,
      code: 'FECHA_NO_PERMITIDA',
    });
  });

  it('el horizonte se cuenta desde el día de Madrid: el 31-dic a las 23:30 UTC ya es 1-ene', () => {
    // 2026-12-31T23:30Z = 1-ene-2027 00:30 Madrid → hoy + 60 = 2-mar-2027.
    const nocheVieja = new Date('2026-12-31T23:30:00Z');
    expect(contratarBono([], { tipo: 'PLUS', desde: '2027-03-02' }, nocheVieja).ok).toBe(true);
    expect(contratarBono([], { tipo: 'PLUS', desde: '2027-03-03' }, nocheVieja)).toEqual({
      ok: false,
      code: 'FECHA_NO_PERMITIDA',
    });
  });
});
