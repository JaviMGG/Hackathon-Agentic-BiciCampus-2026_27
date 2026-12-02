import { Router } from 'express';
import { z } from 'zod';
import { listarVehiculos } from '../application/vehiculos.js';
import type { Db } from '../infra/db.js';

// Query de GET /vehiculos. Todo opcional; los filtros se combinan con Y (E1 R5).
const Consulta = z.object({
  tipo: z.enum(['BICI', 'PATINETE']).optional(),
  estacionId: z.string().regex(/^[A-Za-z0-9-]{1,20}$/).optional(),
  soloDisponibles: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  bateriaMin: z.string().regex(/^\d{1,3}$/).transform(Number).pipe(z.number().int().min(0).max(100)).optional(),
  estado: z.enum(['DISPONIBLE', 'RESERVADO', 'EN_USO', 'AVERIADO', 'FUERA_DE_ESTACION']).optional(),
});

export function vehiculosRouter(db: Db): Router {
  const router = Router();

  router.get('/vehiculos', (req, res) => {
    const consulta = Consulta.safeParse(req.query);
    if (!consulta.success) {
      // 422 = petición inválida. La épica no asigna código de error a este caso (ver proposal.md).
      res.status(422).json({ message: 'Parámetros de búsqueda no válidos' });
      return;
    }
    res.status(200).json(listarVehiculos(db, consulta.data));
  });

  return router;
}
