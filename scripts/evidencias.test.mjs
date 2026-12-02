// Tests de scripts/evidencias.mjs. Ejecutan el script como CLI en un repo temporal.
// Uso: node --test scripts/evidencias.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const SCRIPT = path.resolve(import.meta.dirname, 'evidencias.mjs');

const ESTADO = [
  '# Estado del trabajo',
  '',
  '## Épicas',
  '',
  '| Épica | Estado | Historias | Notas |',
  '|---|---|---|---|',
  '| E1 | publicada | US-1–US-3 | |',
  '',
  '## Historias',
  '',
  '| Historia | Issue | Épica | Estado | Rama | Siguiente paso | Dueño |',
  '|---|---|---|---|---|---|---|',
  '| US-1 | #9 | E1 | fusionada | a | — | — |',
  '| US-2 | #10 | E1 | aprobada | b | /spec US-2 | — |',
  '| US-3 | #11 | E1 | fusionada | c | — | — |',
  '',
  '## Bloqueos',
  '',
].join('\n');

const INDICE = [
  '<!-- Generado por npm run indices -->',
  '',
  '| Épica | Regla | Código | Historia | Spec | Test | Commit |',
  '|---|---|---|---|---|---|---|',
  '| E2 | R5 | `BATERIA_INSUFICIENTE` | US-4 | openspec/specs/p.md | apps/api/src/p.test.ts | abc123 |',
  '| E1 | R6 | — | US-2 | — | — | — |',
  '',
].join('\n');

const CAMBIOS = [
  '# Registro',
  '',
  '| CR | hora descarga | hora entrada (TZ=Europe/Madrid date +%H:%M) | change | historias | ficheros |',
  '|----|---|---|---|---|---|',
  '| CR1 | 17:47 | 17:55 | cr-1-bateria | US-4 | estado.md |',
  '',
].join('\n');

function repo({ estado = ESTADO, indice = null, cambios = null, costes = {}, tests = null, agentes = [] } = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'evidencias-'));
  const w = (rel, txt) => {
    mkdirSync(path.dirname(path.join(dir, rel)), { recursive: true });
    writeFileSync(path.join(dir, rel), txt);
  };
  mkdirSync(path.join(dir, 'docs', 'evidencias'), { recursive: true });
  w('docs/plan/estado.md', estado);
  if (indice !== null) w('docs/indice-reglas.md', indice);
  if (cambios !== null) w('docs/plan/cambios-log.md', cambios);
  for (const [nombre, filas] of Object.entries(costes)) {
    w(`docs/evidencias/coste-${nombre}.md`, ['## Coste', '', '| Última | Modelo | Sesión | Coste |', '|---|---|---|---|', ...filas, ''].join('\n'));
  }
  if (tests !== null) for (const [rel, txt] of Object.entries(tests)) w(rel, txt);
  for (const a of agentes) w(`.claude/agents/${a}`, '# agente\n');
  return dir;
}

function evidencias(dir) {
  return spawnSync(process.execPath, [SCRIPT], { cwd: dir, encoding: 'utf8' });
}
const leer = (dir, rel) => readFileSync(path.join(dir, rel), 'utf8');

test('sin fuentes genera los cuatro ficheros, avisa de lo que falta y no falla', () => {
  const dir = repo();
  const r = evidencias(dir);
  assert.equal(r.status, 0);
  assert.match(r.stderr, /no existe docs\/indice-reglas\.md/);
  assert.match(r.stderr, /no hay docs\/evidencias\/coste-/);
  // Sin índice ni registro de CR se omiten esos dos; coste y cifras siempre se generan
  for (const f of ['coste.md', 'cifras.md']) {
    assert.ok(existsSync(path.join(dir, 'docs/evidencias/generados', f)), `falta ${f}`);
  }
  assert.ok(!existsSync(path.join(dir, 'docs/evidencias/generados/trazabilidad.md')));
  assert.ok(!existsSync(path.join(dir, 'docs/evidencias/generados/cambios-requisitos.md')));
});

test('cuenta historias desde la sección ## Historias y no desde la tabla de épicas', () => {
  const dir = repo();
  evidencias(dir);
  const cifras = leer(dir, 'docs/evidencias/generados/cifras.md');
  assert.match(cifras, /\| historias \| 3 \|/);
  assert.match(cifras, /\| historias fusionadas \| 2 \|/);
  assert.match(cifras, /Estados de historia: fusionada 2, aprobada 1/);
});

test('suma los informes coste-<nombre>.md por persona y calcula el coste por historia', () => {
  const dir = repo({
    costes: {
      brad: ['| t | haiku | a | 1.20 $ |'],
      nacho: ['| t | sonnet | b | 0.80 $ |', '| t | sonnet | c | 0.00 $ |'],
    },
  });
  evidencias(dir);
  const coste = leer(dir, 'docs/evidencias/generados/coste.md');
  assert.match(coste, /\| brad \| Implementación \| 1 \| 1\.20 \$ \|/);
  assert.match(coste, /\| nacho \| Orquestación \| 2 \| 0\.80 \$ \|/);
  assert.match(coste, /\*\*Total: 2\.00 \$\*\*/);
  // 2,00 $ entre 3 historias (2 aprobadas/fusionadas en estado.md + 1)
  assert.match(leer(dir, 'docs/evidencias/generados/cifras.md'), /\| coste por historia \(\$\) \| 0\.67 \|/);
});

test('sin informes de coste no muestra un coste por historia de 0,00', () => {
  const dir = repo();
  evidencias(dir);
  assert.match(leer(dir, 'docs/evidencias/generados/cifras.md'), /coste por historia \(\$\) \| — \(sin informes de coste\)/);
});

test('la trazabilidad usa épica+regla y solo elige como ejemplo filas con historia, spec, test y commit', () => {
  const dir = repo({ indice: INDICE });
  evidencias(dir);
  const t = leer(dir, 'docs/evidencias/generados/trazabilidad.md');
  assert.match(t, /2 reglas, 1 con historia, spec, test y commit/);
  assert.match(t, /- \*\*Regla:\*\* `E2\.R5` → `BATERIA_INSUFICIENTE`/);
  assert.match(t, /- \*\*Commit:\*\* `abc123`/);
  assert.doesNotMatch(t, /`E1\.R6` →/);
  assert.match(t, /\| E1\.R6 \| — \| US-2 \| — \| — \| — \|/);
});

test('sin ninguna fila completa no inventa un ejemplo', () => {
  const dir = repo({ indice: '| Épica | Regla | Código | Historia | Spec | Test | Commit |\n|---|---|---|---|---|---|---|\n| E1 | R1 | — | — | — | — | — |\n' });
  evidencias(dir);
  assert.match(leer(dir, 'docs/evidencias/generados/trazabilidad.md'), /Ninguna regla tiene historia, spec, test y commit/);
});

test('recoge los CR del registro de /cambio', () => {
  const dir = repo({ cambios: CAMBIOS });
  evidencias(dir);
  const c = leer(dir, 'docs/evidencias/generados/cambios-requisitos.md');
  assert.match(c, /1 CR absorbidos/);
  assert.match(c, /\| CR1 \| 17:47 \| 17:55 \| cr-1-bateria \| US-4 \| estado\.md \|/);
});

test('cuenta tests con [US-n] y agentes, ignorando README y tests sin identificador', () => {
  const dir = repo({
    tests: {
      'apps/api/src/p.test.ts': "it('[US-4] CA1 bateria', () => {});\nit('sin id', () => {});\n",
      'packages/x/src/q.test.ts': "test('[US-5] CA2 otra', () => {});\n",
    },
    agentes: ['revisor.md', 'README.md'],
  });
  evidencias(dir);
  const cifras = leer(dir, 'docs/evidencias/generados/cifras.md');
  assert.match(cifras, /\| tests con \[US-n\] \| 2 \|/);
  assert.match(cifras, /\| agentes \(\.claude\/agents\) \| 1 \|/);
});

test('nunca sobrescribe los ficheros escritos a mano de docs/evidencias/', () => {
  const dir = repo();
  writeFileSync(path.join(dir, 'docs/evidencias/coste.md'), 'REFLEXIÓN DEL EQUIPO\n');
  writeFileSync(path.join(dir, 'docs/evidencias/cambios-requisitos.md'), 'NOTAS A MANO\n');
  evidencias(dir);
  assert.equal(leer(dir, 'docs/evidencias/coste.md'), 'REFLEXIÓN DEL EQUIPO\n');
  assert.equal(leer(dir, 'docs/evidencias/cambios-requisitos.md'), 'NOTAS A MANO\n');
});
