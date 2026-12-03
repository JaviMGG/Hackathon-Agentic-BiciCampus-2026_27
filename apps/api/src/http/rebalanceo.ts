import { Router } from 'express';
import { ejecutarRebalanceo } from '../application/rebalanceo.js';
import type { Db } from '../infra/db.js';

export function rebalanceoRouter(db: Db, ahora: () => Date): Router {
  const router = Router();

  // Sin cuerpo ni parámetros: no hay entrada que validar. Fuera de horario responde 200 sin hacer nada (W1).
  router.post('/rebalanceo', (_req, res) => {
    res.status(200).json(ejecutarRebalanceo(db, ahora()));
  });

  return router;
}
