#!/usr/bin/env node
// Puerta 1: publica las historias de una épica como issues de GitHub.
//
// Uso:  npm run publicar -- E1 [--dry-run] [--archivo ruta.md]
//
// - Se niega si el borrador no empieza por "ESTADO: APROBADO".
// - Idempotente: si ya existe un issue con título "[US-n] …", no lo recrea.
// - Añade las filas nuevas a docs/plan/estado.md.
// Sin dependencias: solo Node y la CLI `gh`. Cero tokens.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const ESTADO_MD = path.join(ROOT, 'docs', 'plan', 'estado.md');
const ESTADO_HEADER =
  '# Estado de las historias\n\n| US | Épica | Título | Estimación | Estado | Issue |\n|---|---|---|---|---|---|\n';

function fail(msg) {
  console.error(`✗ ${msg}`);
  process.exit(1);
}

/** Separa el borrador en historias por las cabeceras `## [US-n] Título`. */
function parseHistorias(texto) {
  const lineas = texto.split(/\r?\n/);
  const historias = [];
  let actual = null;
  for (const linea of lineas) {
    const m = /^## \[US-(\d+)\]\s*(.+?)\s*$/.exec(linea);
    if (m) {
      actual = { n: Number(m[1]), titulo: m[2], lineas: [] };
      historias.push(actual);
    } else if (/^## /.test(linea)) {
      actual = null; // otra sección (p. ej. "## Cobertura"): fuera de las historias
    } else if (actual) {
      actual.lineas.push(linea);
    }
  }
  return historias.map((h) => ({ ...h, cuerpo: h.lineas.join('\n').trim() }));
}

function estimacion(cuerpo) {
  const m = /\*\*Estimaci[oó]n:?\*\*:?\s*([SML])\b/i.exec(cuerpo);
  return m ? m[1].toUpperCase() : null;
}

function cuerpoIssue(h, epica) {
  const cabecera = `Parte de la épica ${epica} · fichero: docs/epicas/${epica}.md`;
  return h.cuerpo.includes(`Parte de la épica ${epica}`) ? h.cuerpo : `${cabecera}\n\n${h.cuerpo}`;
}

function gh(args) {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (e) {
    const motivo = e.code === 'ENOENT' ? 'La CLI `gh` no está instalada.' : String(e.stderr || e.message).trim().split('\n')[0];
    return fail(`gh ${args.slice(0, 2).join(' ')} falló: ${motivo}  (¿has hecho \`gh auth login\`?)`);
  }
}

/**
 * Número del issue ya existente con título "[US-n] …".
 * Se lee la lista real y se filtra aquí: la búsqueda de GitHub (--search) usa un índice que
 * tarda en actualizarse y no ve los issues recién creados, lo que provocaba duplicados.
 * Si hay varios, se devuelve el más antiguo (el original).
 */
function buscarIssue(n) {
  const salida = gh(['issue', 'list', '--state', 'all', '--json', 'number,title', '--limit', '1000']);
  const prefijo = `[US-${n}] `;
  const hits = JSON.parse(salida || '[]').filter((i) => i.title.startsWith(prefijo));
  return hits.length ? Math.min(...hits.map((i) => i.number)) : null;
}

function asegurarLabel(nombre, cache) {
  if (cache.has(nombre)) return;
  const existentes = JSON.parse(gh(['label', 'list', '--json', 'name', '--limit', '200']) || '[]');
  existentes.forEach((l) => cache.add(l.name));
  if (!cache.has(nombre)) {
    gh(['label', 'create', nombre, '--color', 'ededed']);
    cache.add(nombre);
  }
}

function anadirFila(h, epica, est, issue) {
  const existente = fs.existsSync(ESTADO_MD) ? fs.readFileSync(ESTADO_MD, 'utf8') : ESTADO_HEADER;
  if (new RegExp(`^\\| US-${h.n} \\|`, 'm').test(existente)) return false;
  const titulo = h.titulo.replace(/\|/g, '\\|');
  const fila = `| US-${h.n} | ${epica} | ${titulo} | ${est ?? '—'} | listo | #${issue} |\n`;
  fs.mkdirSync(path.dirname(ESTADO_MD), { recursive: true });
  fs.writeFileSync(ESTADO_MD, existente.endsWith('\n') ? existente + fila : existente + '\n' + fila);
  return true;
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const iArchivo = args.indexOf('--archivo');
  const archivoOpt = iArchivo >= 0 ? args[iArchivo + 1] : null;
  const epica = args.find((a, i) => !a.startsWith('--') && args[i - 1] !== '--archivo');

  if (!epica || !/^(E\d+|CR\d+)$/.test(epica)) fail('Uso: npm run publicar -- <E1|CR1> [--dry-run]');

  const archivo = archivoOpt ? path.resolve(archivoOpt) : path.join(ROOT, 'docs', 'historias', `${epica}.md`);
  if (!fs.existsSync(archivo)) fail(`No existe ${path.relative(ROOT, archivo)}. Genera el borrador con el agente analista.`);

  const texto = fs.readFileSync(archivo, 'utf8');
  const primera = texto.replace(/^﻿/, '').split(/\r?\n/, 1)[0].trim();
  if (primera !== 'ESTADO: APROBADO') {
    fail(`El borrador ${path.relative(ROOT, archivo)} está en "${primera}". Una persona debe cambiar la primera línea a "ESTADO: APROBADO" (puerta 1).`);
  }

  const historias = parseHistorias(texto);
  if (historias.length === 0) fail('No hay historias con cabecera "## [US-n] Título" en el borrador.');
  const ids = historias.map((h) => h.n);
  if (new Set(ids).size !== ids.length) fail('Hay ids US-n repetidos en el borrador.');

  const labels = new Set();
  let creados = 0;
  let omitidos = 0;

  for (const h of historias) {
    const titulo = `[US-${h.n}] ${h.titulo}`;
    const est = estimacion(h.cuerpo);
    const existente = buscarIssue(h.n);
    if (existente) {
      console.log(`= ${titulo}: ya existe (#${existente}), se omite`);
      omitidos++;
      if (!dryRun) anadirFila(h, epica, est, existente);
      continue;
    }
    if (dryRun) {
      console.log(`+ ${titulo}: se crearía (labels: historia${est ? `, estimacion:${est}` : ''})`);
      continue;
    }
    const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'publicar-')), 'cuerpo.md');
    fs.writeFileSync(tmp, cuerpoIssue(h, epica));
    const etiquetas = ['historia'];
    if (est) etiquetas.push(`estimacion:${est}`);
    etiquetas.forEach((l) => asegurarLabel(l, labels));
    const url = gh(['issue', 'create', '--title', titulo, '--body-file', tmp, ...etiquetas.flatMap((l) => ['--label', l])]);
    const numero = Number(url.split('/').pop());
    anadirFila(h, epica, est, numero);
    console.log(`+ ${titulo}: creado → ${url}`);
    creados++;
  }

  console.log(`\n${dryRun ? '(simulacro) ' : ''}${historias.length} historias · ${creados} creadas · ${omitidos} ya existían`);
}

if (require.main === module) main();
module.exports = { parseHistorias, estimacion, cuerpoIssue };
