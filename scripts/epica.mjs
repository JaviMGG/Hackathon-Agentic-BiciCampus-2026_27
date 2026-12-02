/*Código	Significa	Qué hace /ciclo
0	Guardado o sin cambios	Sigue
1	Argumento mal escrito	Revisar el comando
2	Aún no publicado (404)	Esperar y reintentar más tarde
3	Fallo de red o respuesta HTML	Avisar a una persona
4	Existe y la wiki ha cambiado	Avisar: hace falta una persona para decidir*/

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const BASE = 'https://salvador-manzanera-ntt.github.io/NTTDATAxUPV-Agentic-Hackathon/epicas/';
const DESTINO = 'docs/epicas';
const [id, ...resto] = process.argv.slice(2);
const forzar = resto.includes('--forzar');

if (!id || !/^(E\d+|CR\d+)$/.test(id)) {
  console.error('Uso: npm run epica -- <E0..E4 | CR1 | CR2> [--forzar]');
  process.exit(1);
}
const url = `${BASE}${id}.md`;
let res;
try {
  res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
} catch (e) {
  console.error(`No se pudo conectar con la wiki: ${e.message}`);
  process.exit(3);
}

if (res.status === 404) {
  console.error(`${id} aún no está publicado en la wiki (404). Prueba más tarde.`);
  process.exit(2);
}
if (!res.ok) {
  console.error(`La wiki respondió ${res.status} ${res.statusText}`);
  process.exit(3);
}
const nuevo = (await res.text()).replace(/\r\n/g, '\n');

if (nuevo.trimStart().startsWith('<')) {
  console.error(`La wiki devolvió HTML en lugar de Markdown para ${id}. ¿Está bien el nombre?`);
  process.exit(3);
}
const ruta = path.join(DESTINO, `${id}.md`);

if (existsSync(ruta)) {
  const actual = (await readFile(ruta, 'utf8')).replace(/\r\n/g, '\n');
  if (actual === nuevo) {
    console.log(`${ruta}: sin cambios.`);
    process.exit(0);
  }
  if (!forzar) {
    console.error(`${ruta} ya existe y la versión de la wiki es distinta.`);
    console.error(`Si quieres actualizarla: npm run epica -- ${id} --forzar  y revisa con git diff.`);
    process.exit(4);
  }
}
await mkdir(DESTINO, { recursive: true });
await writeFile(ruta, nuevo, 'utf8');
console.log(`Guardado ${ruta} (${nuevo.split('\n').length} líneas) desde ${url}`);
