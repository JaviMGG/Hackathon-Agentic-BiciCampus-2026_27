// Tests del parser de scripts/indices.mjs (node:test, sin dependencias).
// Ejecutar: node --test scripts/indices.test.mjs   (lo llama `npm test` en la raíz).
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { citas, seccionesDeHistoria } from './indices.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const leer = (rel) => readFileSync(path.join(ROOT, rel), 'utf8');

/** Devuelve la sección de la historia `id` dentro de un fichero de historias real. */
function seccionReal(rel, id) {
  const sec = seccionesDeHistoria(leer(rel)).find((s) => s.includes(`[${id}]`));
  assert.ok(sec, `no encuentro [${id}] en ${rel}`);
  return sec;
}

describe('citas de reglas', () => {
  it('acepta "E2 R5" y "E2.R5"', () => {
    assert.deepEqual(citas('ver E2 R5 y E2.R6'), ['E2 R5', 'E2 R6']);
  });

  it('expande rangos con en dash y con guion', () => {
    assert.deepEqual(citas('E3 R3–R4'), ['E3 R3', 'E3 R4']);
    assert.deepEqual(citas('E2 R8-R9'), ['E2 R8', 'E2 R9']);
  });

  it('no inventa reglas sin rango', () => {
    assert.deepEqual(citas('E3 R3 sin rango'), ['E3 R3']);
  });
});

describe('secciones de historia', () => {
  const texto = [
    '# Historias',
    '',
    '## [US-1] Primera',
    'Reglas: E1 R1',
    '### Criterios',
    'Escenario: CA1 (E1.R2)',
    '',
    '## Cobertura',
    '| E3 R3 | US-1 |',
    '',
    '## [US-2] Segunda',
    'Reglas: E2 R5',
    '',
    '## Notas',
    'Ver E3 R4',
  ].join('\n');

  it('una historia no se extiende hasta el siguiente encabezado de igual nivel que no sea de historia', () => {
    const [us1, us2] = seccionesDeHistoria(texto);
    assert.ok(us1.includes('E1 R1') && us1.includes('(E1.R2)'), 'incluye sus propios criterios (### sigue dentro)');
    assert.ok(!citas(us1).includes('E3 R3'), 'la tabla de Cobertura no es de US-1');
    assert.deepEqual(citas(us2), ['E2 R5'], 'Notas no es de US-2');
  });

  it('las secciones sin [US-n] no generan historias', () => {
    assert.equal(seccionesDeHistoria('# Solo título\n\n## Notas\nE3 R3').length, 0);
  });
});

describe('regresiones sobre las historias reales', () => {
  it('US-11 (CR1) no cita E3 R3: esa cita era de la nota de US-9', () => {
    const r = citas(seccionReal('docs/historias/CR1.md', 'US-11'));
    assert.ok(!r.includes('E3 R3'));
    for (const regla of ['E2 R5', 'E2 R8', 'E2 R9']) assert.ok(r.includes(regla), `US-11 debe citar ${regla}`);
  });

  it('US-9 (CR1) cubre E3 R3 y E3 R4 (rango "E3 R3–R4")', () => {
    const r = citas(seccionReal('docs/historias/CR1.md', 'US-9'));
    assert.ok(r.includes('E3 R3') && r.includes('E3 R4'));
  });

  it('US-8 (E2) no hereda la tabla de Cobertura de E2', () => {
    assert.ok(!seccionReal('docs/historias/E2.md', 'US-8').includes('## Cobertura'));
    assert.ok(!citas(seccionReal('docs/historias/E2.md', 'US-8')).includes('E2 R7'));
  });
});

// Quita la última celda de cada fila (la columna Commit).
const sinColumnaCommit = (t) => t.split('\n').map((l) => l.replace(/\|\s*[^|]*\|\s*$/, '|')).join('\n');

describe('reproducibilidad del índice', () => {
  it('regenerar docs/indice-reglas.md no cambia nada respecto a HEAD', () => {
    execFileSync('node', ['scripts/indices.mjs'], { cwd: ROOT, stdio: 'pipe' });
    const generado = readFileSync(path.join(ROOT, 'docs', 'indice-reglas.md'), 'utf8');
    const commiteado = execFileSync('git', ['show', 'HEAD:docs/indice-reglas.md'], { cwd: ROOT, encoding: 'utf8' });
    // La columna Commit sale del historial de git. En un clon superficial (CI) solo hay un commit,
    // así que ahí se compara todo salvo esa columna; en un clon completo, todo.
    const superficial = execFileSync('git', ['rev-parse', '--is-shallow-repository'], { cwd: ROOT, encoding: 'utf8' }).trim() === 'true';
    if (superficial) {
      assert.equal(sinColumnaCommit(generado), sinColumnaCommit(commiteado));
    } else {
      assert.equal(generado, commiteado, 'hay que regenerar docs/indice-reglas.md y commitearlo');
    }
  });
});
