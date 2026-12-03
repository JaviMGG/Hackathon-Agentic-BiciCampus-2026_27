import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { relojReal } from './application/reloj.js';
import { abrirBaseDeDatos } from './infra/db.js';

const PORT = Number(process.env.PORT ?? 3001);
// Solo local: la web llega por el proxy de Vite. Para exponerla, fijar HOST explícitamente.
const HOST = process.env.HOST ?? '127.0.0.1';

// Misma ruta que el seed: apps/api/data/bicicampus.db
const here = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(here, '../data/bicicampus.db');
mkdirSync(dirname(dbPath), { recursive: true });

createApp({ db: abrirBaseDeDatos(dbPath), ahora: relojReal }).listen(PORT, HOST, () => {
  console.log(`API escuchando en http://${HOST}:${PORT}/api`);
});
