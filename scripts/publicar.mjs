#!/usr/bin/env node
// Puerta 1: publica las historias de una épica como issues de GitHub.
//
// Uso:  npm run publicar -- E1 [--dry-run] [--archivo ruta.md]
//
// - Se niega si el borrador no empieza por "ESTADO: APROBADO".
// - Idempotente: si ya existe un issue con título "[US-n] …", no lo recrea.
// - Rellena docs/plan/estado.md: una fila por historia (estado `aprobada`) y la épica pasa a `publicada`.
// Sin dependencias: solo Node y la CLI `gh`. Cero tokens.
//
// Códigos de salida: 0 ok · 1 uso incorrecto o puerta cerrada · 2 fallo de gh.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ESTADO_MD = path.join(ROOT, 'docs', 'plan', 'estado.md');

function fail(msg, code = 1) {
  console.error(`✗ ${msg}`);
  process.exit(code);
}

/**
 * Separa el borrador en historias por las cabeceras `## [US-n] Título`.
 * Una línea `Modifica: US-n` marca una historia que modifica otra ya existente (cambio de
 * requisitos). Se acepta justo antes de la cabecera (no pertenece al cuerpo de la historia anterior)
 * o justo después de ella, antes de cualquier otro contenido; en ambos casos la historia lleva
 * `modifica: true`. Los separadores `---` del final de cada historia se descartan.
 */
export function parseHistorias(texto) {
  const historias = [];
  let actual = null;
  let modifica = false;
  for (const linea of texto.split(/\r?\n/)) {
    const m = /^## \[US-(\d+)\]\s*(.+?)\s*$/.exec(linea);
    if (m) {
      actual = { n: Number(m[1]), titulo: m[2], modifica, lineas: [] };
      modifica = false;
      historias.push(actual);
    } else if (/^Modifica:\s*US-\d+\s*$/.test(linea)) {
      if (actual && actual.lineas.every((l) => l.trim() === '')) {
        actual.modifica = true; // tras el encabezado, antes de cualquier otro contenido
      } else {
        modifica = true; // antes del encabezado: va con la historia siguiente
        actual = null; // corta la historia anterior: esta línea no es suya
      }
    } else if (/^## /.test(linea)) {
      actual = null; // otra sección (p. ej. "## Cobertura"): fuera de las historias
      modifica = false;
    } else if (actual) {
      actual.lineas.push(linea);
    }
  }
  return historias.map(({ lineas, ...h }) => ({ ...h, cuerpo: lineas.join('\n').replace(/\n*-{3,}\s*$/, '').trim() }));
}

export function estimacion(cuerpo) {
  const m = /\*\*Estimaci[oó]n:?\*\*:?\s*([SML])\b/i.exec(cuerpo);
  return m ? m[1].toUpperCase() : null;
}

export function cuerpoIssue(h, epica) {
  const cabecera = `Parte de la épica ${epica} · fichero: docs/epicas/${epica}.md`;
  return h.cuerpo.includes(`Parte de la épica ${epica}`) ? h.cuerpo : `${cabecera}\n\n${h.cuerpo}`;
}

/** `Consultar estaciones con su disponibilidad` → `consultar-estaciones-con-su-disponibilidad`. */
export function slug(titulo) {
  return titulo
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .slice(0, 5)
    .join('-');
}

function gh(args) {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (e) {
    const motivo = e.code === 'ENOENT' ? 'La CLI `gh` no está instalada.' : String(e.stderr || e.message).trim().split('\n')[0];
    return fail(`gh ${args.slice(0, 2).join(' ')} falló: ${motivo}  (¿has hecho \`gh auth login\`?)`, 2);
  }
}

/**
 * Número del issue ya existente con título "[US-n] …".
 * Se lee la lista real y se filtra aquí: la búsqueda de GitHub (--search) usa un índice que
 * tarda en actualizarse y no ve los issues recién creados, lo que provocaba duplicados (LEC-002).
 * Si hay varios, se devuelve el más antiguo (el original).
 */
function buscarIssue(n) {
  const salida = gh(['issue', 'list', '--state', 'all', '--json', 'number,title', '--limit', '1000']);
  const prefijo = `[US-${n}] `;
  const hits = JSON.parse(salida || '[]').filter((i) => i.title.startsWith(prefijo));
  return hits.length ? Math.min(...hits.map((i) => i.number)) : null;
}

/**
 * Historia que modifica otra ya publicada: se añade un comentario al issue existente con los
 * criterios nuevos y se etiqueta `cambio-requisitos`. Idempotente: el comentario lleva una marca
 * oculta y no se repite. Devuelve true si comentó, false si ya estaba.
 */
function comentarModificacion(h, epica, issue, dryRun, labels) {
  const marca = `<!-- publicar:${epica}:US-${h.n} -->`;
  const comentarios = JSON.parse(gh(['issue', 'view', String(issue), '--json', 'comments']) || '{"comments":[]}').comments;
  if (comentarios.some((c) => c.body.includes(marca))) return false;
  if (dryRun) return true;
  const cuerpo = `${marca}\n## Cambio de requisitos ${epica}\n\nEsta historia se modifica. Criterios añadidos (los anteriores se mantienen, salvo indicación):\n\n${h.cuerpo}`;
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'publicar-')), 'comentario.md');
  fs.writeFileSync(tmp, cuerpo);
  asegurarLabel('cambio-requisitos', labels);
  gh(['issue', 'comment', String(issue), '--body-file', tmp]);
  gh(['issue', 'edit', String(issue), '--add-label', 'cambio-requisitos']);
  return true;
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

/**
 * Añade la fila de la historia a la tabla `## Historias` de estado.md (si no existe ya).
 * Columnas: Historia | Issue | Épica | Estado | Rama | Siguiente paso | Dueño.
 */
export function conFilaHistoria(md, h, epica, issue) {
  if (new RegExp(`^\\| US-${h.n} \\|`, 'm').test(md)) return { md, cambiado: false };
  const titulo = h.titulo.replace(/\|/g, '\\|');
  const fila = `| US-${h.n} | #${issue} | ${epica} | aprobada | us-${h.n}-${slug(titulo)} | /spec US-${h.n} | — |`;
  const lineas = md.split('\n');
  const i = lineas.findIndex((l) => /^## Historias\b/.test(l));
  if (i < 0) fail('docs/plan/estado.md no tiene la sección "## Historias".');
  // Última línea de tabla de la sección (empieza por "|"); si no hay ninguna, tras la cabecera.
  let fin = i;
  for (let j = i + 1; j < lineas.length && !/^## /.test(lineas[j]); j++) if (lineas[j].startsWith('|')) fin = j;
  lineas.splice(fin + 1, 0, fila);
  return { md: lineas.join('\n'), cambiado: true };
}

/** Marca la épica como `publicada` y rellena su columna Historias (US-1–US-3). */
export function conEpicaPublicada(md, epica, ids) {
  const rango = ids.length === 1 ? `US-${ids[0]}` : `US-${Math.min(...ids)}–US-${Math.max(...ids)}`;
  const re = new RegExp(`^\\| ${epica}\\s*\\|[^\\n]*$`, 'm');
  const fila = (md.match(re) || [null])[0];
  if (!fila) return md; // épica sin fila (p. ej. un CR): no se inventa
  const celdas = fila.split('|').slice(1, -1).map((c) => c.trim());
  const nueva = `| ${epica.padEnd(5)} | ${'publicada'.padEnd(10)} | ${rango.padEnd(17)} | ${celdas[3] ?? ''} |`;
  return md.replace(re, nueva);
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
  if (!fs.existsSync(ESTADO_MD)) fail('No existe docs/plan/estado.md.');

  const texto = fs.readFileSync(archivo, 'utf8');
  const primera = texto.replace(/^﻿/, '').split(/\r?\n/, 1)[0].trim();
  if (primera !== 'ESTADO: APROBADO') {
    fail(`El borrador ${path.relative(ROOT, archivo)} está en "${primera}". Una persona debe cambiar la primera línea a "ESTADO: APROBADO" (puerta 1).`);
  }

  const historias = parseHistorias(texto);
  if (historias.length === 0) fail('No hay historias con cabecera "## [US-n] Título" en el borrador.');
  const ids = historias.map((h) => h.n);
  if (new Set(ids).size !== ids.length) fail('Hay ids US-n repetidos en el borrador.');

  // Antes de crear nada: toda historia «Modifica» necesita su issue. Si falta, no se publica ninguna
  // (evita una publicación a medias que parara a mitad del bucle).
  const sinIssue = historias.filter((h) => h.modifica && !buscarIssue(h.n)).map((h) => `US-${h.n}`);
  if (sinIssue.length) {
    fail(`${sinIssue.join(', ')} está marcada «Modifica» pero su issue no existe: publica antes la épica que la crea. No se ha publicado nada.`);
  }

  const labels = new Set();
  let md = fs.readFileSync(ESTADO_MD, 'utf8');
  let creados = 0;
  let omitidos = 0;
  let modificados = 0;

  for (const h of historias) {
    const titulo = `[US-${h.n}] ${h.titulo}`;
    const est = estimacion(h.cuerpo);
    const existente = buscarIssue(h.n);
    if (h.modifica) {
      if (!existente) fail(`US-${h.n} está marcada «Modifica» pero no existe su issue: publica antes la épica que la crea.`);
      const nuevo = comentarModificacion(h, epica, existente, dryRun, labels);
      console.log(`${nuevo ? '~' : '='} ${titulo}: ${nuevo ? (dryRun ? 'se comentaría' : 'comentado') : 'ya comentado'} en #${existente} (modificada por ${epica})`);
      nuevo ? modificados++ : omitidos++;
      continue;
    }
    if (existente) {
      console.log(`= ${titulo}: ya existe (#${existente}), se omite`);
      omitidos++;
      md = conFilaHistoria(md, h, epica, existente).md;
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
    md = conFilaHistoria(md, h, epica, Number(url.split('/').pop())).md;
    console.log(`+ ${titulo}: creado → ${url}`);
    creados++;
  }

  if (!dryRun) {
    md = conEpicaPublicada(md, epica, ids);
    fs.writeFileSync(ESTADO_MD, md);
  }
  console.log(`\n${dryRun ? '(simulacro) ' : ''}${historias.length} historias · ${creados} creadas · ${modificados} modificadas · ${omitidos} ya existían`);
}

// Solo se ejecuta como script (no al importarlo desde un test).
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
