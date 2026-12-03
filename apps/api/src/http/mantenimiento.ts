import { Router } from 'express';
import { ejecutarMantenimiento } from '../application/mantenimiento.js';
import type { Db } from '../infra/db.js';

// ADR-008 / E2 R12: el mantenimiento es un endpoint que usa el reloj inyectado; no hay cron externo.
export function mantenimientoRouter(db: Db, ahora: () => Date): Router {
  const router = Router();

  // US-8: POST /api/mantenimiento/ejecutar, sin cuerpo → 200 { reservasCaducadas, prestamosExcedidos }.
  router.post('/mantenimiento/ejecutar', (_req, res) => {
    res.status(200).json(ejecutarMantenimiento(db, ahora()));
  });

  return router;
}
