import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { abrirBaseDeDatos } from './infra/db.js';

const PORT = Number(process.env.PORT ?? 3001);

// Misma ruta que el seed: apps/api/data/bicicampus.db
const here = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(here, '../data/bicicampus.db');
mkdirSync(dirname(dbPath), { recursive: true });

createApp({ db: abrirBaseDeDatos(dbPath) }).listen(PORT, () => {
  console.log(`API escuchando en http://localhost:${PORT}/api`);
});
