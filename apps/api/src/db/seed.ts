import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import Database from 'better-sqlite3';

// Ruta fija del stack: apps/api/data/bicicampus.db (git-ignored).
const here = dirname(fileURLToPath(import.meta.url));
const dbPath = resolve(here, '../../data/bicicampus.db');

mkdirSync(dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

// Esqueleto: el esquema real (bicicletas, patinetes, reservas…) llegará con las épicas.
db.exec(`
  CREATE TABLE IF NOT EXISTS _meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  INSERT OR REPLACE INTO _meta (key, value) VALUES ('seeded_at', datetime('now'));
`);

db.close();
console.log(`Base de datos lista en ${dbPath}`);
