import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { abrirBaseDeDatos, sembrarE1, sembrarE2, sembrarE4 } from './db.js';

// Ruta fija del stack: apps/api/data/bicicampus.db (git-ignored).
const here = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(here, '../../data/bicicampus.db');

mkdirSync(dirname(dbPath), { recursive: true });

const db = abrirBaseDeDatos(dbPath);
sembrarE1(db);
sembrarE2(db);
sembrarE4(db);
db.prepare("INSERT OR REPLACE INTO _meta (key, value) VALUES ('seeded_at', datetime('now'))").run();
db.close();
console.log(`Base de datos lista en ${dbPath}`);
