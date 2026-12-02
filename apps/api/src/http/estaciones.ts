import { Router } from 'express';
import { listarEstaciones } from '../application/estaciones.js';
import type { Db } from '../infra/db.js';

export function estacionesRouter(db: Db): Router {
  const router = Router();
  router.get('/estaciones', (_req, res) => {
    res.status(200).json(listarEstaciones(db));
  });
  return router;
}
