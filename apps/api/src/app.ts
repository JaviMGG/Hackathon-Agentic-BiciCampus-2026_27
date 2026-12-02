import express from 'express';
import { estacionesRouter } from './http/estaciones.js';
import { vehiculosRouter } from './http/vehiculos.js';
import type { Db } from './infra/db.js';

export interface AppDeps {
  db: Db;
}

// Fábrica de la aplicación Express. Separada de server.ts para poder testearla
// con Supertest sin abrir ningún puerto. La base se inyecta (memoria en tests).
export function createApp(deps?: AppDeps) {
  const app = express();

  app.use(express.json());

  // Prefijo fijo del stack: /api
  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  if (deps) {
    app.use('/api', estacionesRouter(deps.db));
    app.use('/api', vehiculosRouter(deps.db));
  }

  return app;
}
