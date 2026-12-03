// Tests de la lógica pura de scripts/aprobar.mjs (node:test, sin dependencias ni red).
// Ejecutar: node --test scripts/aprobar.test.mjs
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { aprobarFila, evaluarAprobacion, ficherosDeSpecCambiados } from './aprobar.mjs';

const r = (user, state, commit = 'abc', submittedAt = '2026-12-02T10:00:00Z') => ({ user, state, commit, submittedAt });

describe('evaluarAprobacion', () => {
  it('sin reviews no aprueba', () => {
    assert.equal(evaluarAprobacion([], 'nacho').aprobada, false);
  });

  it('una review APPROVED de otra persona aprueba', () => {
    const v = evaluarAprobacion([r('marcos', 'APPROVED', 'c1')], 'nacho');
    assert.deepEqual([v.aprobada, v.aprobador, v.commit], [true, 'marcos', 'c1']);
  });

  it('la aprobación del propio autor no cuenta', () => {
    const v = evaluarAprobacion([r('nacho', 'APPROVED')], 'nacho');
    assert.equal(v.aprobada, false);
    assert.match(v.motivo, /autor/);
  });

  it('un comentario no es una aprobación', () => {
    assert.equal(evaluarAprobacion([r('marcos', 'COMMENTED')], 'nacho').aprobada, false);
  });

  it('si la última decisión de alguien es CHANGES_REQUESTED, no aprueba', () => {
    const reviews = [r('marcos', 'APPROVED', 'c1', '2026-12-02T10:00:00Z'), r('marcos', 'CHANGES_REQUESTED', 'c2', '2026-12-02T11:00:00Z')];
    assert.equal(evaluarAprobacion(reviews, 'nacho').aprobada, false);
  });

  it('una aprobación posterior sustituye a unos cambios pedidos antes', () => {
    const reviews = [r('marcos', 'CHANGES_REQUESTED', 'c1', '2026-12-02T10:00:00Z'), r('marcos', 'APPROVED', 'c2', '2026-12-02T11:00:00Z')];
    assert.equal(evaluarAprobacion(reviews, 'nacho').aprobada, true);
  });

  it('una review DISMISSED deja sin efecto la aprobación anterior', () => {
    const reviews = [r('marcos', 'APPROVED', 'c1', '2026-12-02T10:00:00Z'), r('marcos', 'DISMISSED', 'c1', '2026-12-02T11:00:00Z')];
    assert.equal(evaluarAprobacion(reviews, 'nacho').aprobada, false);
  });

  it('si otra persona pide cambios, una aprobación ajena no basta', () => {
    const reviews = [r('marcos', 'APPROVED'), r('brad', 'CHANGES_REQUESTED')];
    assert.equal(evaluarAprobacion(reviews, 'nacho').aprobada, false);
  });
});

describe('ficherosDeSpecCambiados', () => {
  it('detecta cambios en el change y en los tests de esa historia', () => {
    const cambiados = ['apps/api/src/domain/x.ts', 'openspec/changes/us-3-buscar-vehiculos/design.md', 'apps/api/src/http/vehiculos.test.ts'];
    assert.deepEqual(ficherosDeSpecCambiados(cambiados, 3), [
      'openspec/changes/us-3-buscar-vehiculos/design.md',
      'apps/api/src/http/vehiculos.test.ts',
    ]);
  });

  it('el código de producción y el estado no invalidan la aprobación', () => {
    assert.deepEqual(ficherosDeSpecCambiados(['apps/api/src/domain/x.ts', 'docs/plan/estado.md'], 3), []);
  });

  it('el change de otra historia no cuenta', () => {
    assert.deepEqual(ficherosDeSpecCambiados(['openspec/changes/us-30-otra/design.md'], 3), []);
  });
});

describe('aprobarFila', () => {
  const md = [
    '| US-2 | #10 | E1 | fusionada | us-2-ficha | — | — |',
    '| US-3 | #11 | E1 | spec | us-3-buscar | puerta 2: revisar spec | — |',
    '| US-4 | #18 | E2 | aprobada | us-4-reservar | /spec US-4 | — |',
  ].join('\n');

  it('cambia solo la fila de la historia', () => {
    const { md: nuevo, estadoActual } = aprobarFila(md, 3);
    const lineas = nuevo.split('\n');
    assert.equal(estadoActual, 'spec');
    assert.equal(lineas.length, 3);
    assert.equal(lineas[0], '| US-2 | #10 | E1 | fusionada | us-2-ficha | — | — |');
    assert.match(lineas[1], /^\| US-3 \| #11 \| E1 \| spec-aprobada \| us-3-buscar \| \/implementar US-3 \| — \|$/);
    assert.equal(lineas[2], '| US-4 | #18 | E2 | aprobada | us-4-reservar | /spec US-4 | — |');
  });

  it('respeta los saltos de línea CRLF', () => {
    const { md: nuevo } = aprobarFila(md.replaceAll('\n', '\r\n'), 3);
    assert.equal(nuevo.split('\r\n').length, 3);
    assert.ok(!/[^\r]\n/.test(nuevo));
  });

  it('US-3 no confunde la fila de US-30', () => {
    const { md: nuevo } = aprobarFila('| US-30 | #1 | E9 | spec | r30 | x | — |\n' + md, 3);
    assert.match(nuevo, /^\| US-30 \| #1 \| E9 \| spec \|/);
  });

  it('falla si la historia no existe', () => {
    assert.throws(() => aprobarFila(md, 99), /US-99/);
  });
});
