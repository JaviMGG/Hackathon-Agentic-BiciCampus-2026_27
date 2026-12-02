#!/usr/bin/env node
// verificar.js — paso 6 del flujo de agentes (docs/sistema-agentes.md).
// Uso: npm run verificar -- US-<n>
// Genera docs/qa/us-<n>.json y sale con código 1 si alguna puerta no pasa.
'use strict';

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const RAIZ = __dirname;
const DIR_HISTORIAS = path.join(RAIZ, 'docs', 'historias');
const DIR_EPICAS = path.join(RAIZ, 'docs', 'epicas');
const DIR_QA = path.join(RAIZ, 'docs', 'qa');
const WIN = process.platform === 'win32';
const GLOB_TESTS = ['**/*.test.ts', '**/*.test.tsx'];

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, {
    cwd: RAIZ,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
    shell: WIN,
    ...opts,
  });
  return { code: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '', error: r.error?.message };
}

// ---------- 1. Criterios de la historia (docs/historias/*.md) ----------
// Formato esperado (plantilla de historia): una línea `Escenario: CAn <nombre>`
// dentro de la sección de la historia, cuyo encabezado contiene `US-n`.
function criteriosDeHistoria(id) {
  if (!fs.existsSync(DIR_HISTORIAS)) {
    throw new Error('no existe docs/historias/ (la genera el agente analista, paso 2)');
  }
  const reHeading = new RegExp(`^(#{1,6})\\s.*\\b${id}\\b`);
  const reCA = /Escenario:\s*CA(\d+)\b/;
  const hallazgos = [];

  for (const fichero of fs.readdirSync(DIR_HISTORIAS).filter((f) => f.endsWith('.md')).sort()) {
    const lineas = fs.readFileSync(path.join(DIR_HISTORIAS, fichero), 'utf8').split('\n');
    lineas.forEach((linea, i) => {
      const h = reHeading.exec(linea);
      if (!h) return;
      const nivel = h[1].length;
      const cas = new Set();
      for (let j = i + 1; j < lineas.length; j++) {
        const hj = /^(#{1,6})\s/.exec(lineas[j]);
        if (hj && hj[1].length <= nivel) break;
        const m = reCA.exec(lineas[j]);
        if (m) cas.add(Number(m[1]));
      }
      hallazgos.push({ fichero: path.join('docs', 'historias', fichero), numeros: [...cas].sort((a, b) => a - b) });
    });
  }

  if (hallazgos.length === 0) throw new Error(`no encuentro ${id} en docs/historias/*.md`);
  // Una historia modificada por un CR aparece en varios ficheros (E1.md + CR1.md): los CA se suman.
  // Si dos ficheros repiten el mismo CAn no se puede saber a cuál corresponde el test: error.
  const ficheros = hallazgos.map((h) => h.fichero);
  const vistos = new Set();
  for (const h of hallazgos) {
    for (const n of h.numeros) {
      if (vistos.has(n)) throw new Error(`${id}: CA${n} repetido en ${ficheros.join(', ')}`);
      vistos.add(n);
    }
  }
  if (vistos.size === 0) {
    throw new Error(`${id} no tiene criterios "Escenario: CAn" en ${ficheros.join(', ')}`);
  }
  return { fichero: ficheros.join(', '), numeros: [...vistos].sort((a, b) => a - b) };
}

// ---------- 2. Tests Vitest por criterio ----------
function workspaces() {
  const out = [];
  for (const base of ['apps', 'packages']) {
    const dir = path.join(RAIZ, base);
    if (!fs.existsSync(dir)) continue;
    for (const nombre of fs.readdirSync(dir)) {
      const ws = path.join(dir, nombre);
      const pj = path.join(ws, 'package.json');
      if (!fs.existsSync(pj)) continue;
      const json = JSON.parse(fs.readFileSync(pj, 'utf8'));
      if (json.devDependencies?.vitest || json.dependencies?.vitest) out.push(ws);
    }
  }
  return out;
}

function ejecutarVitest(ws) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'verificar-'));
  const salida = path.join(tmp, 'vitest.json');
  const r = run('npx', ['--no', 'vitest', 'run', '--reporter=json', `--outputFile=${salida}`], { cwd: ws });
  let reporte = null;
  try {
    reporte = JSON.parse(fs.readFileSync(salida, 'utf8'));
  } catch {
    /* sin reporte: se marca como fallo del workspace */
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  return {
    workspace: path.relative(RAIZ, ws),
    exitCode: r.code,
    error: r.error ?? (reporte ? undefined : r.stderr.slice(-2000)),
    reporte,
  };
}

function testsPorCriterio(id, criterios, resultados) {
  const reTest = new RegExp(`\\[${id}\\] CA(\\d+)\\b`);
  const porCA = new Map(criterios.map((n) => [n, []]));
  const huerfanos = [];

  for (const { nombre, estado } of resultados) {
    const m = reTest.exec(nombre);
    if (!m) continue;
    const n = Number(m[1]);
    const entrada = { nombre, estado };
    if (porCA.has(n)) porCA.get(n).push(entrada);
    else huerfanos.push(entrada);
  }

  const mapa = {};
  for (const [n, tests] of porCA) {
    let estado;
    if (tests.length === 0) estado = 'sin-test';
    else if (tests.some((t) => t.estado === 'failed')) estado = 'fallando';
    else if (tests.every((t) => t.estado === 'passed')) estado = 'ok';
    else estado = 'no-ejecutado';
    mapa[`CA${n}`] = { estado, tests };
  }
  return { mapa, huerfanos };
}

// ---------- 3. Tests intactos desde la spec ----------
function shaSpec(id) {
  const r = run('git', ['log', '--format=%H%x09%s', 'HEAD']);
  if (r.code !== 0) return null;
  for (const linea of r.stdout.split('\n')) {
    const tab = linea.indexOf('\t');
    if (tab < 0) continue;
    const sha = linea.slice(0, tab);
    const asunto = linea.slice(tab + 1);
    if (asunto.startsWith(`spec(${id})`)) return sha; // el más reciente primero
  }
  return null;
}

function testsIntactos(id) {
  const sha = shaSpec(id);
  if (!sha) {
    return { specSha: null, ok: false, motivo: `no hay commit spec(${id}) en HEAD`, modificados: [] };
  }
  // Solo cuentan commits propios de la rama: se excluyen merges y lo que ya está en origin/main
  // (tests heredados de otras historias). Sin origin/main, se compara el diff completo.
  const hayMain = run('git', ['rev-parse', '--verify', '--quiet', 'origin/main']).code === 0;
  const desdeSpec = hayMain
    ? run('git', ['log', '--no-merges', '--name-only', '--pretty=format:', `${sha}..HEAD`, '--not', 'origin/main', '--', ...GLOB_TESTS])
    : run('git', ['diff', '--name-only', `${sha}..HEAD`, '--', ...GLOB_TESTS]);
  const sinCommit = run('git', ['diff', '--name-only', 'HEAD', '--', ...GLOB_TESTS]);
  const modificados = [...new Set([...desdeSpec.stdout.split('\n'), ...sinCommit.stdout.split('\n')])]
    .map((s) => s.trim())
    .filter(Boolean)
    .sort();
  return {
    specSha: sha,
    ok: modificados.length === 0,
    modificados,
  };
}

// ---------- 4. Códigos de error: usados vs contrato de las épicas ----------
// Códigos que no salen de una épica pero son contrato por decisión del equipo:
// INTERNAL_ERROR (ADR-004) y los genéricos de petición inválida / no encontrado (ADR-009).
const CODIGOS_ADR = ['INTERNAL_ERROR', 'PETICION_INVALIDA', 'NO_ENCONTRADO'];

function codigosContrato() {
  const set = new Set(CODIGOS_ADR);
  for (const f of fs.readdirSync(DIR_EPICAS).filter((f) => f.endsWith('.md'))) {
    for (const linea of fs.readFileSync(path.join(DIR_EPICAS, f), 'utf8').split('\n')) {
      if (!linea.trim().startsWith('|')) continue;
      for (const celda of linea.split('|')) {
        // Una celda puede listar varios códigos separados por '/': `A` / `B` (p. ej. CR2 W7 y W8).
        const t = celda.trim();
        if (!/^`[A-Z][A-Z0-9_]+`(\s*\/\s*`[A-Z][A-Z0-9_]+`)*$/.test(t)) continue;
        for (const m of t.matchAll(/`([A-Z][A-Z0-9_]+)`/g)) set.add(m[1]);
      }
    }
  }
  return set;
}

function codigosUsados() {
  const reCode = /\bcode\s*:\s*['"`]([A-Z][A-Z0-9_]+)['"`]/g;
  const usados = new Map(); // código -> ficheros
  const pendientes = [];
  for (const base of ['apps', 'packages']) {
    const dir = path.join(RAIZ, base);
    if (fs.existsSync(dir)) pendientes.push(path.join(dir));
  }
  while (pendientes.length) {
    const dir = pendientes.pop();
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name === 'node_modules' || ent.name === 'dist') continue;
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) pendientes.push(p);
      else if (/\.(ts|tsx|js|mjs)$/.test(ent.name)) {
        const texto = fs.readFileSync(p, 'utf8');
        for (const m of texto.matchAll(reCode)) {
          const rel = path.relative(RAIZ, p);
          if (!usados.has(m[1])) usados.set(m[1], new Set());
          usados.get(m[1]).add(rel);
        }
      }
    }
  }
  return usados;
}

// ---------- 5. npm audit (informativo) ----------
function auditoria() {
  const r = run('npm', ['audit', '--json']);
  try {
    const j = JSON.parse(r.stdout);
    return {
      exitCode: r.code,
      resumen: j.metadata?.vulnerabilities ?? null,
      paquetes: Object.entries(j.vulnerabilities ?? {}).map(([nombre, v]) => ({ nombre, severidad: v.severity })),
      error: j.error?.summary,
    };
  } catch {
    return { exitCode: r.code, error: 'salida de npm audit no es JSON', stderr: r.stderr.slice(-1000) };
  }
}

// ---------- Principal ----------
function main() {
  const arg = process.argv[2];
  if (!arg || !/^US-\d+$/i.test(arg)) {
    console.error('Uso: npm run verificar -- US-<n>');
    return 2;
  }
  const ID = arg.toUpperCase();
  const slug = ID.toLowerCase();
  const salida = path.join(DIR_QA, `${slug}.json`);
  const generadoEn = new Date().toISOString();
  fs.mkdirSync(DIR_QA, { recursive: true });

  let historia;
  try {
    historia = criteriosDeHistoria(ID);
  } catch (e) {
    fs.writeFileSync(salida, JSON.stringify({ historia: ID, generadoEn, veredicto: 'FALLA', error: e.message }, null, 2) + '\n');
    console.error(`FALLA: ${e.message}`);
    return 1;
  }

  const criterios = historia.numeros.map((n) => `CA${n}`);
  const vitest = workspaces().map(ejecutarVitest);
  const resultados = vitest.flatMap((v) =>
    (v.reporte?.testResults ?? []).flatMap((f) =>
      (f.assertionResults ?? []).map((a) => ({ nombre: a.fullName, estado: a.status })),
    ),
  );
  const porCriterio = testsPorCriterio(ID, historia.numeros, resultados);
  const intactos = testsIntactos(ID);

  const contrato = codigosContrato();
  const usados = codigosUsados();
  const desconocidos = [...usados.keys()].filter((c) => !contrato.has(c)).sort();

  const audit = auditoria();

  const puertas = {
    criterios: criterios.every((c) => porCriterio.mapa[c].estado === 'ok'),
    testsIntactos: intactos.ok,
    codigos: desconocidos.length === 0,
    vitest: vitest.length > 0 && vitest.every((v) => v.exitCode === 0 && v.reporte),
  };
  const pasa = Object.values(puertas).every(Boolean);

  const out = {
    historia: ID,
    generadoEn,
    fuenteCriterios: historia.fichero,
    veredicto: pasa ? 'PASA' : 'FALLA',
    puertas,
    criterios,
    testsPorCriterio: porCriterio.mapa,
    testsHuerfanos: porCriterio.huerfanos,
    testsIntactosDesdeSpec: intactos,
    codigosDesconocidos: desconocidos,
    codigosUsados: [...usados.keys()].sort().map((c) => ({ codigo: c, ficheros: [...usados.get(c)].sort() })),
    codigosContrato: [...contrato].sort(),
    vitest: vitest.map((v) => ({
      workspace: v.workspace,
      exitCode: v.exitCode,
      total: v.reporte?.numTotalTests ?? null,
      pasados: v.reporte?.numPassedTests ?? null,
      fallidos: v.reporte?.numFailedTests ?? null,
      error: v.error,
    })),
    npmAudit: audit,
  };

  fs.writeFileSync(salida, JSON.stringify(out, null, 2) + '\n');

  console.log(`${ID}: ${out.veredicto} → ${path.relative(RAIZ, salida)}`);
  for (const [k, v] of Object.entries(puertas)) console.log(`  ${v ? 'ok  ' : 'FAIL'} ${k}`);
  for (const c of criterios) console.log(`  ${c}: ${porCriterio.mapa[c].estado}`);
  if (desconocidos.length) console.log(`  códigos desconocidos: ${desconocidos.join(', ')}`);
  if (audit.resumen) console.log(`  npm audit (informativo): ${JSON.stringify(audit.resumen)}`);
  return pasa ? 0 : 1;
}

process.exitCode = main();
