#!/usr/bin/env node
// Uso: npm run impacto -- CR1
// Lee docs/epicas/CRn.md + docs/indice-reglas.md y escribe docs/plan/impacto-CRn.md
// Sin dependencias y sin modelo: 0 tokens.
const fs = require('fs');
const path = require('path');

const cr = process.argv[2];
if (!cr || !/^CR\d+$/i.test(cr)) {
    console.error('Uso: npm run impacto -- CR1');
    process.exit(1);
}
const CR = cr.toUpperCase();
const rutaCR = `docs/epicas/${CR}.md`;
const rutaIndice = 'docs/indice-reglas.md';
const salida = `docs/plan/impacto-${CR}.md`;

if (!fs.existsSync(rutaCR)) {
    console.error(`No existe ${rutaCR}. Descárgalo antes: npm run epica -- ${CR}`);
    process.exit(1);
}
if (!fs.existsSync(rutaIndice)) {
    console.error(`No existe ${rutaIndice}. Genéralo antes: npm run indices`);
    process.exit(1);
}

const textoCR = fs.readFileSync(rutaCR, 'utf8');

// 1. Extraer del CR: reglas, códigos de error y números con unidad
const unicos = (a) => [...new Set(a)];
const reglas = unicos(textoCR.match(/\bE\d+\.R\d+\b/g) || []);
const codigos = unicos(textoCR.match(/\b[A-Z][A-Z0-9]+(?:_[A-Z0-9]+)+\b/g) || []);
const valores = unicos(
    (textoCR.match(/\b\d+(?:[.,]\d+)?\s?(?:%|min|h|€|céntimos|cent)(?![\p{L}])/giu) || []).map((v) => v.trim())
);

// 2. Leer el índice de reglas (tabla markdown, columnas por nombre de cabecera)
const filasIndice = [];
let cabecera = null;
for (const linea of fs.readFileSync(rutaIndice, 'utf8').split('\n')) {
    if (!linea.trim().startsWith('|')) continue;
    const celdas = linea.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    if (celdas.every((c) => /^:?-+:?$/.test(c))) continue; // separador
    if (!cabecera) { cabecera = celdas.map((c) => c.toLowerCase()); continue; }
    const fila = {};
    cabecera.forEach((h, i) => (fila[h] = celdas[i] || ''));
    filasIndice.push(fila);
}
const col = (f, nombre) => {
    const k = Object.keys(f).find((h) => h.startsWith(nombre));
    return k ? f[k] : '';
};

// 3. Cruzar CR con el índice
const afectadas = [];
const reglasEnIndice = new Set();
const codigosEnIndice = new Set();
for (const f of filasIndice) {
    // El índice separa épica y regla en dos columnas y pone el código entre comillas invertidas
    const regla = `${col(f, 'épica')}.${col(f, 'regla')}`; // "E2.R5"
    const codigo = (col(f, 'cód') || col(f, 'cod')).replace(/`/g, ''); // "`BATERIA_INSUFICIENTE`"
    const porRegla = reglas.includes(regla);
    const porCodigo = !!codigo && codigos.includes(codigo);
    if (porRegla || porCodigo) {
        afectadas.push({
            regla, codigo, historia: col(f, 'historia'), spec: col(f, 'spec'),
                       test: col(f, 'test'), commit: col(f, 'commit'),
                       motivo: [porRegla && 'regla citada', porCodigo && 'código citado'].filter(Boolean).join(' + '),
        });
        if (porRegla) reglasEnIndice.add(regla);
        if (porCodigo) codigosEnIndice.add(codigo);
    }
}
// Un código puede estar en varias filas del índice: se resta por conjunto, no con splice
const reglasNuevas = reglas.filter((r) => !reglasEnIndice.has(r));
const codigosNuevos = codigos.filter((c) => !codigosEnIndice.has(c));

// 4. Buscar literales (códigos y valores) en specs y tests para no depender solo del índice
function ficheros(dir, ext, acc = []) {
    if (!fs.existsSync(dir)) return acc;
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        if (e.name === 'node_modules' || e.name.startsWith('.')) continue;
        const p = path.join(dir, e.name);
        if (e.isDirectory()) ficheros(p, ext, acc);
        else if (ext.some((x) => e.name.endsWith(x))) acc.push(p);
    }
    return acc;
}
const candidatos = [
    ...ficheros('openspec/specs', ['.md']),
    ...ficheros('apps', ['.test.ts', '.test.tsx']),
    ...ficheros('packages', ['.test.ts']),
];
const apariciones = (literal) =>
candidatos
.filter((f) => fs.readFileSync(f, 'utf8').includes(literal))
.map((f) => f.split(path.sep).join('/'));

const porCodigo = codigos.map((c) => ({ c, ficheros: apariciones(c) }));
const porValor = valores.map((v) => ({ v, ficheros: apariciones(v) })).filter((x) => x.ficheros.length);

// 5. Escribir el informe
const lista = (a) => (a.length ? a.map((x) => `\`${x}\``).join(', ') : '—');
const out = [];
out.push(`# Impacto de ${CR}`, '', `Generado por \`npm run impacto -- ${CR}\` a partir de \`${rutaCR}\` y \`${rutaIndice}\`.`, '');
out.push('## Extraído del CR', '', `- Reglas citadas: ${lista(reglas)}`, `- Códigos de error: ${lista(codigos)}`, `- Valores con unidad: ${lista(valores)}`, '');
out.push('## Afecta a algo existente', '');
if (afectadas.length) {
    out.push('| Regla | Código | Historia | Spec | Test | Commit | Motivo |', '|---|---|---|---|---|---|---|');
    for (const a of afectadas)
        out.push(`| ${a.regla} | ${a.codigo} | ${a.historia} | ${a.spec} | ${a.test} | ${a.commit} | ${a.motivo} |`);
} else out.push('Ninguna fila del índice coincide.');
out.push('', '## Es nuevo (no está en el índice)', '', `- Reglas: ${lista(reglasNuevas)}`, `- Códigos de error: ${lista(codigosNuevos)}`, '');
out.push('## Dónde aparecen en specs y tests', '');
for (const x of porCodigo) out.push(`- \`${x.c}\`: ${x.ficheros.length ? x.ficheros.map((f) => `\`${f}\``).join(', ') : 'sin apariciones'}`);
for (const x of porValor) out.push(`- \`${x.v}\`: ${x.ficheros.map((f) => `\`${f}\``).join(', ')} (revisar si es el valor que cambia)`);
if (!porCodigo.length && !porValor.length) out.push('—');
out.push('', '## Historias a reabrir', '', lista(unicos(afectadas.flatMap((a) => a.historia.split(',').map((h) => h.trim())).filter((h) => h && h !== '—'))), '');

fs.mkdirSync(path.dirname(salida), { recursive: true });
fs.writeFileSync(salida, out.join('\n'));
console.log(`OK → ${salida} (${afectadas.length} reglas existentes, ${reglasNuevas.length} reglas nuevas, ${codigosNuevos.length} códigos nuevos)`);
if (!reglas.length && !codigos.length)
    console.warn('Aviso: el CR no cita reglas (E2.R5) ni códigos de error; revisa el informe a mano.');
