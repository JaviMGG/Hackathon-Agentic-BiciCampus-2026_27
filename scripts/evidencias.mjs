#!/usr/bin/env node
// Uso: npm run evidencias
// Genera docs/evidencias/generados/ a partir del repo para que las cifras del pitch
// salgan del repo. Sin dependencias y sin modelo: 0 tokens.
//
// Entradas (si falta una, se avisa y se omite su parte):
//   docs/indice-reglas.md            → trazabilidad.md   (indices.js de Brad)
//   docs/plan/cambios-log.md         → cambios-requisitos.md (registro de /cambio)
//   docs/evidencias/coste-<nombre>.md → coste.md          (salida de budget.js report)
//   docs/plan/estado.md, apps/ packages/, .claude/agents/ → cifras.md
//
// Los ficheros escritos a mano (sistema-agentes.md, lecciones.md, coste.md de reflexión)
// no se tocan: el script escribe solo dentro de docs/evidencias/generados/.

import { readFileSync, writeFileSync, existsSync, readdirSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';

const SALIDA_DIR = 'docs/evidencias/generados';
const FASES = {
  nacho: 'Orquestación',
  marcos: 'Requisitos',
  brad: 'Implementación',
  javier: 'Calidad',
  hector: 'Cambio y entrega',
};

const avisos = [];
const aviso = (m) => { avisos.push(m); console.warn(`Aviso: ${m}`); };

// Lee la primera tabla markdown de un fichero y devuelve filas como objetos (cabecera en minúsculas).
// Si se pasa `seccion`, solo se lee la tabla bajo el encabezado "## <seccion>".
function leerTabla(texto, seccion = null) {
  const filas = [];
  let cabecera = null;
  let lineas = texto.split('\n');
  if (seccion) {
    const i = lineas.findIndex((l) => l.trim() === `## ${seccion}`);
    if (i < 0) return filas;
    const fin = lineas.findIndex((l, j) => j > i && l.startsWith('## '));
    lineas = lineas.slice(i + 1, fin < 0 ? undefined : fin);
  }
  for (const linea of lineas) {
    if (!linea.trim().startsWith('|')) { if (cabecera && filas.length) break; continue; }
    const celdas = linea.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    if (celdas.every((c) => /^:?-+:?$/.test(c))) continue;
    if (!cabecera) { cabecera = celdas.map((c) => c.toLowerCase()); continue; }
    const fila = {};
    cabecera.forEach((h, i) => (fila[h] = celdas[i] || ''));
    filas.push(fila);
  }
  return filas;
}
const col = (f, nombre) => {
  const k = Object.keys(f).find((h) => h.startsWith(nombre));
  return k ? f[k] : '';
};
const leer = (p) => readFileSync(p, 'utf8');

function recorrer(dir, pred, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
    const p = path.join(dir, e.name);
    if (e.isDirectory()) recorrer(p, pred, acc);
    else if (pred(p)) acc.push(p);
  }
  return acc;
}

mkdirSync(SALIDA_DIR, { recursive: true });
const cifras = {};

// 1. Trazabilidad desde el índice de reglas
let filasIndice = [];
if (existsSync('docs/indice-reglas.md')) {
  filasIndice = leerTabla(leer('docs/indice-reglas.md'));
  const vacio = (v) => !v || v === '—';
  const completas = filasIndice.filter((f) => ['historia', 'spec', 'test', 'commit'].every((k) => !vacio(col(f, k))));
  const ejemplo = completas[0];
  const out = [
    '# Trazabilidad (generado)', '',
    `Generado por \`npm run evidencias\` desde \`docs/indice-reglas.md\`. ${filasIndice.length} reglas, ${completas.length} con historia, spec, test y commit.`, '',
    '## Ejemplo completo', '',
  ];
  if (ejemplo) {
    const epica = col(ejemplo, 'épica');
    const regla = `${epica}.${col(ejemplo, 'regla')}`;
    out.push(
      `- **Épica:** \`${epica}\` (\`docs/epicas/${epica}.md\`)`,
      `- **Regla:** \`${regla}\`${vacio(col(ejemplo, 'código')) ? '' : ` → ${col(ejemplo, 'código')}`}`,
      `- **Historia:** ${col(ejemplo, 'historia')}`,
      `- **Spec:** \`${col(ejemplo, 'spec')}\``,
      `- **Test:** \`${col(ejemplo, 'test')}\``,
      `- **Commit:** \`${col(ejemplo, 'commit')}\``, '',
      '_El criterio de aceptación en texto no está en el índice: añadirlo a mano si el jurado lo pide._', '',
    );
  } else out.push('Ninguna regla tiene historia, spec, test y commit todavía.', '');
  out.push('## Todas las reglas', '', '| Regla | Código | Historia | Spec | Test | Commit |', '|---|---|---|---|---|---|');
  for (const f of filasIndice)
    out.push(`| ${col(f, 'épica')}.${col(f, 'regla')} | ${col(f, 'código') || col(f, 'cod')} | ${col(f, 'historia')} | ${col(f, 'spec')} | ${col(f, 'test')} | ${col(f, 'commit')} |`);
  writeFileSync(`${SALIDA_DIR}/trazabilidad.md`, out.join('\n') + '\n');
  cifras['reglas en el índice'] = filasIndice.length;
} else aviso('no existe docs/indice-reglas.md (lo genera indices.js): se omite trazabilidad.md');

// 2. Cambios de requisitos desde el registro de /cambio
let cr = [];
if (existsSync('docs/plan/cambios-log.md')) {
  cr = leerTabla(leer('docs/plan/cambios-log.md')).filter((f) => /^CR\d+$/i.test(col(f, 'cr')));
  const out = [
    '# Cambios de requisitos (generado)', '',
    `Generado desde \`docs/plan/cambios-log.md\`. ${cr.length} CR absorbidos.`, '',
    '| CR | Hora descarga | Hora entrada | Change | Historias | Ficheros |', '|---|---|---|---|---|---|',
  ];
  for (const f of cr)
    out.push(`| ${col(f, 'cr')} | ${col(f, 'hora descarga')} | ${col(f, 'hora entrada')} | ${col(f, 'change')} | ${col(f, 'historias')} | ${col(f, 'ficheros')} |`);
  if (!cr.length) out.push('| — | — | — | — | — | — |');
  writeFileSync(`${SALIDA_DIR}/cambios-requisitos.md`, out.join('\n') + '\n');
  cifras['CR absorbidos'] = cr.length;
} else aviso('no existe docs/plan/cambios-log.md: se omite cambios-requisitos.md');

// 3. Coste por persona desde los informes coste-<nombre>.md
const informes = readdirSync(path.join('docs', 'evidencias'))
  .filter((n) => /^coste-.+\.md$/.test(n));
const porPersona = [];
for (const n of informes) {
  const nombre = n.replace(/^coste-|\.md$/g, '').toLowerCase();
  const sesiones = leerTabla(leer(path.join('docs/evidencias', n)))
    .map((f) => ({ coste: parseFloat(col(f, 'coste')) }))
    .filter((s) => Number.isFinite(s.coste));
  const total = sesiones.reduce((a, s) => a + s.coste, 0);
  porPersona.push({ nombre, fase: FASES[nombre] || '—', sesiones: sesiones.length, total });
}
if (!informes.length) aviso('no hay docs/evidencias/coste-<nombre>.md: se omite el coste por persona');
const costeTotal = porPersona.reduce((a, p) => a + p.total, 0);
{
  const out = [
    '# Coste por persona (generado)', '',
    'Suma de los informes `docs/evidencias/coste-<nombre>.md` (salida de `budget.js report`).', '',
    '| Persona | Fase | Sesiones | Coste |', '|---|---|---|---|',
  ];
  for (const p of porPersona) out.push(`| ${p.nombre} | ${p.fase} | ${p.sesiones} | ${p.total.toFixed(2)} $ |`);
  if (!porPersona.length) out.push('| — | — | — | — |');
  out.push('', `**Total: ${costeTotal.toFixed(2)} $**`, '');
  writeFileSync(`${SALIDA_DIR}/coste.md`, out.join('\n'));
  cifras['coste total ($)'] = costeTotal.toFixed(2);
}

// 4. Cifras de historias, tests y agentes
const estado = existsSync('docs/plan/estado.md') ? leerTabla(leer('docs/plan/estado.md'), 'Historias') : [];
const historias = estado.filter((f) => /^US-\d+$/i.test(col(f, 'historia')));
const porEstado = {};
for (const h of historias) porEstado[col(h, 'estado')] = (porEstado[col(h, 'estado')] || 0) + 1;
cifras['historias'] = historias.length;
cifras['historias fusionadas'] = porEstado['fusionada'] || 0;

const testFiles = [
  ...recorrer('apps', (p) => /\.test\.tsx?$/.test(p)),
  ...recorrer('packages', (p) => /\.test\.tsx?$/.test(p)),
];
let tests = 0;
for (const f of testFiles)
  tests += (leer(f).match(/\b(?:it|test)\(\s*['"`]\[US-\d+\]/g) || []).length;
cifras['tests con [US-n]'] = tests;

const agentes = existsSync('.claude/agents')
  ? readdirSync('.claude/agents').filter((n) => n.endsWith('.md') && n.toLowerCase() !== 'readme.md')
  : [];
cifras['agentes (.claude/agents)'] = agentes.length;

const skills = existsSync('.claude/skills')
  ? readdirSync('.claude/skills').filter((n) => statSync(path.join('.claude/skills', n)).isDirectory())
  : [];
cifras['skills (.claude/skills)'] = skills.length;

const scripts = existsSync('scripts') ? readdirSync('scripts').filter((n) => /\.(m?js|ts)$/.test(n)) : [];
cifras['scripts (scripts/)'] = scripts.length;

cifras['coste por historia ($)'] = historias.length && porPersona.length
  ? (costeTotal / historias.length).toFixed(2)
  : '— (sin informes de coste)';

const out = [
  '# Cifras del pitch (generado)', '',
  'Todas las cifras del pitch deben salir de este fichero.', '',
  '| Cifra | Valor |', '|---|---|',
  ...Object.entries(cifras).map(([k, v]) => `| ${k} | ${v} |`),
  '', `Estados de historia: ${Object.entries(porEstado).map(([k, v]) => `${k} ${v}`).join(', ') || '—'}`,
  '', `Generado con ${avisos.length} aviso(s).`, '',
];
writeFileSync(`${SALIDA_DIR}/cifras.md`, out.join('\n'));

console.log(`OK → ${SALIDA_DIR}/ (trazabilidad, cambios-requisitos, coste, cifras)`);
for (const [k, v] of Object.entries(cifras)) console.log(`  ${k}: ${v}`);
