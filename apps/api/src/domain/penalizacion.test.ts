import { describe, it, expect } from 'vitest';
import { bloqueoActivo } from './penalizacion.js';

// u3 tiene excesos el 2-nov y el 20-nov (a las 09:10 Madrid = 08:10 UTC).
const EXCESOS_U3 = [new Date('2026-11-02T08:10:00Z'), new Date('2026-11-20T08:10:00Z')];

describe('dominio: penalización (E3 R5, tabla de ejemplos)', () => {
  it('[E3 ejemplo] bloqueo: excesos el 2-nov y el 20-nov → bloqueada hasta el 27-nov (misma hora)', () => {
    const ahora = new Date('2026-11-25T08:10:00Z');

    expect(bloqueoActivo(EXCESOS_U3, ahora)?.toISOString()).toBe('2026-11-27T08:10:00.000Z');
  });
});
