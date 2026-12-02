#!/usr/bin/env node
// Puerta 2: comprueba que la spec de una historia la ha aprobado OTRA persona en GitHub
// y, solo entonces, pone su fila de docs/plan/estado.md en `spec-aprobada`.
//
// Uso:  node scripts/aprobar.mjs US-3 [--dry-run]
//
// Aprobar = una review `APPROVED` en la PR de la rama de la historia, hecha por alguien que NO es
// el autor de la PR, que sigue vigente (su última review decisiva) y que se hizo sobre una versión
// en la que la spec y los tests son los mismos que hay ahora. Nadie aprueba por otro: el script
// no acepta «me han dicho que sí».
// Sin dependencias: solo Node, git y la CLI `gh`. Cero tokens.
//
// Códigos de salida: 0 aprobada (o simulacro) · 1 uso incorrecto o falta la aprobación · 2 fallo de gh/git.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ESTADO_MD = path.join(ROOT, 'docs', 'plan', 'estado.md');
const DECISIVAS = new Set(['APPROVED', 'CHANGES_REQUESTED', 'DISMISSED']);

/**
 * Decide si las reviews de una PR aprueban la spec. Pura: no toca GitHub ni git.
 * `reviews`: [{ user, state, commit, submittedAt }] en cualquier orden.
 * Devuelve { aprobada, aprobador, commit, motivo }.
 */
export function evaluarAprobacion(reviews, autor) {
  const ultima = new Map(); // usuario → su última review decisiva
  for (const r of [...reviews].sort((a, b) => String(a.submittedAt).localeCompare(String(b.submittedAt)))) {
    if (DECISIVAS.has(r.state)) ultima.set(r.user, r);
  }
  const vigentes = [...ultima.values()];
  const pidenCambios = vigentes.filter((r) => r.state === 'CHANGES_REQUESTED');
  if (pidenCambios.length) {
    return { aprobada: false, motivo: `${pidenCambios.map((r) => r.user).join(', ')} pide cambios` };
  }
  const aprobadas = vigentes.filter((r) => r.state === 'APPROVED');
  if (aprobadas.length === 0) return { aprobada: false, motivo: 'ninguna review APPROVED vigente' };
  const ajenas = aprobadas.filter((r) => r.user !== autor);
  if (ajenas.length === 0) {
    return { aprobada: false, motivo: `solo aprueba ${autor}, el autor de la PR: no cuenta` };
  }
  const r = ajenas[ajenas.length - 1];
  return { aprobada: true, aprobador: r.user, commit: r.commit, motivo: 'aprobada' };
}

/** ¿Algún fichero de la spec o de los tests cambió después de lo que revisó la persona? */
export function ficherosDeSpecCambiados(cambiados, n) {
  return cambiados.filter((f) => f.startsWith(`openspec/changes/us-${n}-`) || /\.test\.(ts|tsx)$/.test(f));
}

/** Pone la fila de US-n en `spec-aprobada`, sin tocar ninguna otra línea. */
export function aprobarFila(md, n) {
  const re = new RegExp(`^(\\|\\s*US-${n}\\s*\\|[^|\\r\\n]*\\|[^|\\r\\n]*\\|)([^|\\r\\n]*)(\\|[^|\\r\\n]*\\|)([^|\\r\\n]*)(\\|[^|\\r\\n]*\\|)[ \\t]*(?=\\r?$)`, 'm');
  const m = re.exec(md);
  if (!m) throw new Error(`no encuentro la fila de US-${n} en docs/plan/estado.md`);
  const fila = m[0];
  const nueva = `${m[1]} spec-aprobada ${m[3]} /implementar US-${n} ${m[5]}`;
  return { md: md.replace(fila, nueva), estadoActual: m[2].trim() };
}

function sh(cmd, args) {
  try {
    return execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
  } catch (e) {
    const err = new Error(`${cmd} ${args.join(' ')}: ${(e.stderr || e.message).toString().trim()}`);
    err.fallo = true;
    throw err;
  }
}

function fail(msg, code = 1) {
  console.error(`✗ ${msg}`);
  process.exit(code);
}

function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const id = args.find((a) => /^US-\d+$/i.test(a));
  if (!id) fail('Uso: node scripts/aprobar.mjs US-n [--dry-run]');
  const n = Number(id.slice(3));

  const md = fs.readFileSync(ESTADO_MD, 'utf8');
  const fila = new RegExp(`^\\|\\s*US-${n}\\s*\\|(.*)$`, 'm').exec(md);
  if (!fila) fail(`US-${n} no está en docs/plan/estado.md`);
  const celdas = fila[1].split('|').map((c) => c.trim());
  const [, , estado, rama] = celdas;
  if (estado !== 'spec') fail(`US-${n} está en «${estado}»: /aprobar solo vale cuando está en «spec».`);

  const actual = sh('git', ['branch', '--show-current']);
  if (actual !== rama) fail(`Estás en «${actual}» y la historia vive en «${rama}». Cambia de rama.`);

  let pr, reviews;
  try {
    sh('git', ['fetch', '-q', 'origin']);
    const prs = JSON.parse(sh('gh', ['pr', 'list', '--head', rama, '--state', 'open', '--json', 'number,author']));
    if (prs.length !== 1) fail(`Esperaba 1 PR abierta de «${rama}» y hay ${prs.length}. Abre la PR en borrador primero.`);
    pr = prs[0];
    reviews = JSON.parse(sh('gh', ['api', `repos/{owner}/{repo}/pulls/${pr.number}/reviews`, '--paginate']))
      .map((r) => ({ user: r.user.login, state: r.state, commit: r.commit_id, submittedAt: r.submitted_at }));
  } catch (e) {
    fail(e.message, 2);
  }

  const veredicto = evaluarAprobacion(reviews, pr.author.login);
  if (!veredicto.aprobada) {
    fail(`Puerta 2 cerrada en la PR #${pr.number}: ${veredicto.motivo}. Pide a otra persona que pulse Approve.`);
  }

  try {
    const cambiados = sh('git', ['diff', '--name-only', veredicto.commit, 'HEAD']).split('\n').filter(Boolean);
    const tocados = ficherosDeSpecCambiados(cambiados, n);
    if (tocados.length) {
      fail(
        `${veredicto.aprobador} aprobó antes de que cambiaran: ${tocados.join(', ')}. ` +
          'Hace falta una aprobación nueva sobre la versión actual.',
      );
    }
  } catch (e) {
    fail(e.message, 2);
  }

  const { md: nuevo } = aprobarFila(md, n);
  console.log(`✓ US-${n}: aprobada por ${veredicto.aprobador} en la PR #${pr.number}.`);
  if (dryRun) {
    console.log('(simulacro) no se escribe ni se hace commit.');
    return;
  }
  fs.writeFileSync(ESTADO_MD, nuevo);
  try {
    sh('git', ['add', 'docs/plan/estado.md']);
    sh('git', ['commit', '-q', '-m', `estado(US-${n}): spec-aprobada (aprobada por ${veredicto.aprobador} en la PR #${pr.number})`]);
    sh('git', ['push', '-q']);
  } catch (e) {
    fail(e.message, 2);
  }
  console.log(`  Fila actualizada, commit y push hechos. Siguiente paso: /implementar US-${n}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
