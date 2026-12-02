import { Router } from 'express';
import { z } from 'zod';
import { listarEstaciones, obtenerFicha } from '../application/estaciones.js';
import type { Db } from '../infra/db.js';

// Un id que no cumple el formato no puede existir: se trata como estación inexistente (404).
const IdEstacion = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);

export function estacionesRouter(db: Db): Router {
  const router = Router();

  router.get('/estaciones', (_req, res) => {
    res.status(200).json(listarEstaciones(db));
  });

  router.get('/estaciones/:id', (req, res) => {
    const id = IdEstacion.safeParse(req.params.id);
    const ficha = id.success ? obtenerFicha(db, id.data) : null;
    if (!ficha) {
      // La épica solo fija el 404 (E1 R1, ejemplo «Inactiva»); no define un código de error.
      res.status(404).json({ message: 'Estación no encontrada' });
      return;
    }
    res.status(200).json(ficha);
  });

  return router;
}
