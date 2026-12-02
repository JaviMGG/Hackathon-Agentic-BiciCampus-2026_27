import { describe, it, expect } from 'vitest';
import { expiraReserva, reservaCaducada } from './reserva.js';

// Reloj fijado: martes 1-dic-2026, 09:10 (Europe/Madrid = UTC+1 en diciembre).
const creadaEn = new Date('2026-12-01T08:10:00Z');

describe('dominio: reserva (E2 R6)', () => {
  it('[E2 R6] la reserva expira 10 minutos después de crearse', () => {
    const expira = expiraReserva(creadaEn);

    expect(expira.toISOString()).toBe('2026-12-01T08:20:00.000Z');
  });

  it('[E2 R6] no está caducada a los 9 minutos y 59 segundos', () => {
    const expira = expiraReserva(creadaEn);
    const now = new Date('2026-12-01T08:19:59Z');

    expect(reservaCaducada(expira, now)).toBe(false);
  });

  it('[E2 R6] está caducada exactamente a los 10 minutos', () => {
    const expira = expiraReserva(creadaEn);
    const now = new Date('2026-12-01T08:20:00Z');

    expect(reservaCaducada(expira, now)).toBe(true);
  });
});
