// npm run indices
// Genera docs/indice-reglas.md: una fila por regla de las épicas, con su código,
// historia, spec, test y commit. Todo se deduce de los ficheros, nada se escribe a mano.
// Además comprueba que cada fichero de .claude/memory/ tenga su línea en INDEX.md.

import { readFile, writeFile, readdir, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = path.join(ROOT, 'docs', 'indice-reglas.md');
const IGNORAR = new Set(['node_modules', 'dist', '.git', 'coverage']);

const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/');

async function recorrer(dir, filtro, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const nombre of await readdir(dir)) {
    if (IGNORAR.has(nombre)) continue;
    const p = path.join(dir, nombre);
    if ((await stat(p)).isDirectory()) await recorrer(p, filtro, acc);
    else if (filtro(nombre)) acc.push(p);
  }
  return acc;
}

// 1. Reglas: filas "| R1 | ... | `CODIGO` |" de docs/epicas/*.md
async function leerReglas() {
  const reglas = [];
  const ficheros = (await readdir(path.join(ROOT, 'docs', 'epicas')).catch(() => []))
    .filter((f) => /^(E\d+|CR\d+)\.md$/.test(f));
  for (const f of ficheros) {
    const epica = f.replace('.md', '');
    const lineas = (await readFile(path.join(ROOT, 'docs', 'epicas', f), 'utf8')).split('\n');
    for (const linea of lineas) {
      const m = linea.match(/^\|\s*(R\d+)\s*\|(.*)\|\s*$/);
      if (!m) continue;
      const celdas = linea.split('|').map((c) => c.trim()).filter((c) => c !== '');
      const ultima = celdas[celdas.length - 1];
      const cod = ultima.match(/^`([A-Z_]+)`$/);
      reglas.push({ id: `${epica} ${m[1]}`, epica, regla: m[1], codigo: cod ? cod[1] : '—' });
    }
  }
  return reglas;
}

// Forma canónica de citar una regla: "E2 R5" (acepta "E2.R5" y "E2 R5" en los ficheros).
// Los rangos "E3 R3–R4" (o "E3 R3-R4") se expanden a E3 R3 y E3 R4.
const RE_CITA = /\bE(\d+)[ .]R(\d+)(?:\s*[–-]\s*R(\d+))?\b/g;
export const citas = (texto) =>
  [...texto.matchAll(RE_CITA)].flatMap((m) => {
    const desde = Number(m[2]);
    const hasta = m[3] ? Number(m[3]) : desde;
    return Array.from({ length: Math.max(0, hasta - desde) + 1 }, (_, i) => `E${m[1]} R${desde + i}`);
  });

// Trozos de un fichero de historias: cada sección que empieza en un encabezado con [US-n]
// termina en el siguiente encabezado de igual o menor nivel que no sea de historia
// (p. ej. "## Cobertura" o "## Notas" no pertenecen a la última historia).
export function seccionesDeHistoria(texto) {
  const secciones = [];
  let actual = null;
  let nivel = 0;
  for (const linea of texto.split('\n')) {
    const h = linea.match(/^(#+) /);
    if (h && /\[US-\d+\]/.test(linea)) {
      actual = linea + '\n';
      nivel = h[1].length;
      secciones.push(actual);
      continue;
    }
    if (h && actual !== null && h[1].length <= nivel) actual = null;
    if (actual !== null) {
      actual += linea + '\n';
      secciones[secciones.length - 1] = actual;
    }
  }
  return secciones;
}

// 2. Historias: docs/historias/*.md. Cada sección con [US-n] es una historia.
async function leerHistorias() {
  const porRegla = new Map(); // "E2 R5" -> Set("US-7")
  const ficheros = await recorrer(path.join(ROOT, 'docs', 'historias'), (f) => f.endsWith('.md'));
  for (const f of ficheros) {
    const partes = seccionesDeHistoria(await readFile(f, 'utf8'));
    for (const parte of partes) {
      const us = parte.match(/\[US-(\d+)\]/);
      if (!us) continue;
      for (const r of new Set(citas(parte))) {
        if (!porRegla.has(r)) porRegla.set(r, new Set());
        porRegla.get(r).add(`US-${us[1]}`);
      }
    }
  }
  return porRegla;
}

// Una spec es un fichero de openspec/specs/ (fuente de verdad, ya consolidada) o un delta
// de un change en openspec/changes/**/specs/ (activo o archivado). No cuentan proposal.md,
// design.md ni tasks.md: citan reglas, pero no son la spec.
export const esSpec = (relPath) =>
  relPath.endsWith('.md') &&
  (relPath.startsWith('openspec/specs/') || (relPath.startsWith('openspec/changes/') && relPath.includes('/specs/')));

// 3. Specs: specs consolidadas y deltas de changes que citan la regla.
async function leerSpecs() {
  const porRegla = new Map();
  const ficheros = (await recorrer(path.join(ROOT, 'openspec'), (f) => f.endsWith('.md'))).filter((f) => esSpec(rel(f)));
  for (const f of ficheros) {
    for (const r of new Set(citas(await readFile(f, 'utf8')))) {
      if (!porRegla.has(r)) porRegla.set(r, new Set());
      porRegla.get(r).add(rel(f));
    }
  }
  return porRegla;
}

// 4. Tests: *.test.ts(x) con "[US-n] CAk" o "[E2 R5]" en el nombre.
async function leerTests() {
  const porUS = new Map();
  const porRegla = new Map();
  const ficheros = await recorrer(ROOT, (f) => /\.test\.tsx?$/.test(f));
  for (const f of ficheros) {
    const texto = await readFile(f, 'utf8');
    for (const m of texto.matchAll(/\[US-(\d+)\]\s*CA\d+/g)) {
      const us = `US-${m[1]}`;
      if (!porUS.has(us)) porUS.set(us, new Set());
      porUS.get(us).add(rel(f));
    }
    for (const m of texto.matchAll(/\[(E\d+[ .]R\d+)\]/g)) {
      const r = m[1].replace('.', ' ');
      if (!porRegla.has(r)) porRegla.set(r, new Set());
      porRegla.get(r).add(rel(f));
    }
  }
  return { porUS, porRegla };
}

// 5. Commit: último commit cuyo mensaje cita [US-n].
function commitDe(us) {
  const n = us.replace('US-', '');
  try {
    const out = execFileSync('git', ['log', `--grep=\\[US-${n}\\]`, '-1', '--format=%h'], {
      cwd: ROOT,
      encoding: 'utf8',
    }).trim();
    return out || null;
  } catch {
    return null;
  }
}

const sinVacio = (s) => (s && s.size ? [...s].sort() : []);
const fmt = (lista) => (lista.length ? lista.join(', ') : '—');

async function main() {
  const reglas = await leerReglas();
  const historias = await leerHistorias();
  const specs = await leerSpecs();
  const tests = await leerTests();

  const filas = reglas.map((r) => {
    const us = sinVacio(historias.get(r.id));
    const specsR = sinVacio(specs.get(r.id));
    const testsR = new Set([...(tests.porRegla.get(r.id) ?? [])]);
    for (const u of us) for (const t of tests.porUS.get(u) ?? []) testsR.add(t);
    const commits = us.map((u) => commitDe(u)).filter(Boolean);
    const codigo = r.codigo === '—' ? '—' : `\`${r.codigo}\``;
    return `| ${r.epica} | ${r.regla} | ${codigo} | ${fmt(us)} | ${fmt(specsR)} | ${fmt([...testsR].sort())} | ${fmt(commits)} |`;
  });

  const cabecera = [
    '<!-- Generado por `npm run indices`. No editar a mano. -->',
    '',
    '# Índice de reglas',
    '',
    '| Épica | Regla | Código | Historia | Spec | Test | Commit |',
    '|---|---|---|---|---|---|---|',
  ];
  await writeFile(SALIDA, [...cabecera, ...filas, ''].join('\n'), 'utf8');
  console.log(`${rel(SALIDA)}: ${reglas.length} reglas.`);
  if (!reglas.length) console.log('Aviso: no hay reglas en docs/epicas/ todavía.');

  // Comprobación de la memoria: cada fichero de .claude/memory/ debe tener línea en INDEX.md.
  const memDir = path.join(ROOT, '.claude', 'memory');
  const indexPath = path.join(memDir, 'INDEX.md');
  const indice = existsSync(indexPath) ? await readFile(indexPath, 'utf8') : '';
  const sinLinea = [];
  for (const f of await readdir(memDir).catch(() => [])) {
    if (!f.endsWith('.md') || f === 'INDEX.md' || f === 'README.md') continue;
    if (!indice.includes(f)) sinLinea.push(f);
  }
  if (sinLinea.length) {
    console.error(`Faltan en .claude/memory/INDEX.md: ${sinLinea.join(', ')}`);
    process.exit(1);
  }
  console.log('Memoria: todos los ficheros tienen línea en INDEX.md.');
}

// Solo se ejecuta como script (`npm run indices`); al importarlo desde los tests no genera nada.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
