// Tests de scripts/impacto.js. Ejecutan el script como CLI en un repo temporal.
// Uso: node --test scripts/impacto.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const SCRIPT = path.resolve(import.meta.dirname, 'impacto.js');

function repo({ indice = true, cr = null } = {}) {
  const dir = mkdtempSync(path.join(tmpdir(), 'impacto-'));
  mkdirSync(path.join(dir, 'docs', 'epicas'), { recursive: true });
  mkdirSync(path.join(dir, 'docs', 'plan'), { recursive: true });
  if (indice) {
    writeFileSync(path.join(dir, 'docs', 'indice-reglas.md'), [
      '| Épica | Regla | Código | Historia | Spec | Test | Commit |',
      '|---|---|---|---|---|---|---|',
      '| E2 | R5 | `BATERIA_INSUFICIENTE` | US-4, US-5 | openspec/specs/p.md | apps/x.test.ts | abc123 |',
      '| E2 | R8 | `ESTACION_NO_OPERATIVA` | US-7 | — | — | — |',
      '| E1 | R6 | — | US-2 | — | — | — |',
      '',
    ].join('\n'));
  }
  if (cr !== null) writeFileSync(path.join(dir, 'docs', 'epicas', 'CR1.md'), cr);
  return dir;
}

function impacto(dir, args = ['CR1']) {
  return spawnSync(process.execPath, [SCRIPT, ...args], { cwd: dir, encoding: 'utf8' });
}

const CR_BASE = [
  '# CR1',
  'Batería mínima al 25 % (antes 20 %). Código BATERIA_INSUFICIENTE.',
  'Reglas: E2.R5 y E2 R8–R9. Nueva regla E9.R1 con NUEVO_CODIGO_X.',
  'Reserva de 10 min.',
  '',
].join('\n');

test('sin argumento o con argumento mal escrito sale con error de uso', () => {
  const dir = repo({ cr: CR_BASE });
  const r = impacto(dir, []);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Uso: npm run impacto -- CR1/);
  assert.equal(impacto(dir, ['E2']).status, 1);
});

test('si falta la épica del CR sale con error y lo indica', () => {
  const dir = repo({ cr: null });
  const r = impacto(dir);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /No existe docs\/epicas\/CR1\.md/);
});

test('si falta el índice de reglas sale con error y lo indica', () => {
  const dir = repo({ indice: false, cr: CR_BASE });
  const r = impacto(dir);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /No existe docs\/indice-reglas\.md/);
});

test('reconoce reglas con punto, con espacio y en rangos, en formato canónico', () => {
  const dir = repo({ cr: CR_BASE });
  assert.equal(impacto(dir).status, 0);
  const informe = readFileSync(path.join(dir, 'docs/plan/impacto-CR1.md'), 'utf8');
  const citadas = informe.split('\n').find((l) => l.startsWith('- Reglas citadas:'));
  for (const r of ['E2.R5', 'E2.R8', 'E2.R9', 'E9.R1']) assert.match(citadas, new RegExp(r.replace('.', '\\.')));
});

test('separa reglas que afectan a algo existente de las nuevas', () => {
  const dir = repo({ cr: CR_BASE });
  impacto(dir);
  const informe = readFileSync(path.join(dir, 'docs/plan/impacto-CR1.md'), 'utf8');
  const existentes = informe.split('## Afecta a algo existente')[1].split('## Es nuevo')[0];
  assert.match(existentes, /\| E2\.R5 \| BATERIA_INSUFICIENTE \| US-4, US-5 \|/);
  assert.match(existentes, /\| E2\.R8 \| ESTACION_NO_OPERATIVA \| US-7 \|/);
  assert.doesNotMatch(existentes, /E9\.R1/);
  const nuevas = informe.split('## Es nuevo')[1].split('## Dónde')[0];
  assert.match(nuevas, /Reglas: `E2\.R9`, `E9\.R1`/); // E2.R9 tampoco está en el índice de la fixture
  assert.match(nuevas, /Códigos de error: `NUEVO_CODIGO_X`/);
});

test('las historias a reabrir se separan por coma, sin duplicados ni celdas vacías', () => {
  const dir = repo({ cr: CR_BASE });
  impacto(dir);
  const informe = readFileSync(path.join(dir, 'docs/plan/impacto-CR1.md'), 'utf8');
  const reabrir = informe.split('## Historias a reabrir')[1].trim();
  assert.equal(reabrir, '`US-4`, `US-5`, `US-7`');
});

test('extrae valores con unidad y avisa si el CR no cita reglas ni códigos', () => {
  const dir = repo({ cr: CR_BASE });
  impacto(dir);
  const informe = readFileSync(path.join(dir, 'docs/plan/impacto-CR1.md'), 'utf8');
  assert.match(informe, /Valores con unidad: .*`25 %`/);
  assert.match(informe, /`10 min`/);

  const vacio = repo({ cr: '# CR1\nSin nada relevante.\n' });
  const r = impacto(vacio);
  assert.equal(r.status, 0);
  assert.match(r.stderr, /el CR no cita reglas/);
  assert.ok(existsSync(path.join(vacio, 'docs/plan/impacto-CR1.md')));
});

test('relaciona un cambio de valor («antes 20 %») con las reglas de las épicas que citan ese valor', () => {
  const dir = repo({ cr: '# CR1\nEl umbral de batería pasa al 25 % (antes 20 %).\n' });
  writeFileSync(path.join(dir, 'docs/epicas/E1.md'), '| R6 | Un patinete con batería **< 20 %** se muestra. | — |\n');
  writeFileSync(path.join(dir, 'docs/epicas/E2.md'), '| R5 | Un patinete necesita **batería ≥ 20 %**. | `BATERIA_INSUFICIENTE` |\n');
  const r = impacto(dir);
  assert.equal(r.status, 0);
  const informe = readFileSync(path.join(dir, 'docs/plan/impacto-CR1.md'), 'utf8');
  assert.match(informe, /- Valores anteriores \(«antes X»\): `20 %`/);
  assert.match(informe, /- Reglas de las épicas con esos valores: `E1\.R6`, `E2\.R5`/);
  const existentes = informe.split('## Afecta a algo existente')[1].split('## Es nuevo')[0];
  assert.match(existentes, /\| E1\.R6 \| — \| US-2 \| — \| — \| — \| valor 20% en la regla \|/);
  assert.match(existentes, /\| E2\.R5 \| BATERIA_INSUFICIENTE \|.*valor 20% en la regla/);
});

test('un valor que no aparece en ninguna regla de las épicas no relaciona nada', () => {
  const dir = repo({ cr: '# CR1\nNuevo tope de 7 % solo.\n' });
  writeFileSync(path.join(dir, 'docs/epicas/E1.md'), '| R6 | Un patinete con batería **< 20 %** se muestra. | — |\n');
  const r = impacto(dir);
  assert.equal(r.status, 0);
  const informe = readFileSync(path.join(dir, 'docs/plan/impacto-CR1.md'), 'utf8');
  assert.match(informe, /- Reglas de las épicas con esos valores: —/);
  assert.match(r.stderr, /no cita reglas, códigos de error ni valores/);
});
