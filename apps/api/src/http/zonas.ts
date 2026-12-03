import { Router } from 'express';
import { z } from 'zod';
import { crearZona, listarZonas } from '../application/zonas.js';
import type { Db } from '../infra/db.js';
import { enviarError } from './errores.js';

// Sin autenticación real (E0): quien crea la zona llega en el cuerpo como usuarioId.
const Cuerpo = z.object({
  usuarioId: z.string().regex(/^[A-Za-z0-9-]{1,20}$/),
  nombre: z.string().trim().min(1).max(100),
  tipo: z.enum(['LIBRE', 'PROHIBIDA']),
});

const MENSAJES = {
  ROL_NO_AUTORIZADO: 'Solo un GESTOR puede crear zonas',
  PETICION_INVALIDA: 'Hacen falta un usuario válido, un nombre y un tipo LIBRE o PROHIBIDA',
} as const;

export function zonasRouter(db: Db): Router {
  const router = Router();

  // US-10: GET /api/zonas → 200 [{ id, nombre, tipo }] ordenadas por id.
  router.get('/zonas', (_req, res) => {
    res.status(200).json(listarZonas(db));
  });

  // US-10: POST /api/zonas { usuarioId, nombre, tipo } → 201 { id, nombre, tipo } (CR1 C1).
  router.post('/zonas', (req, res) => {
    const cuerpo = Cuerpo.safeParse(req.body);
    if (!cuerpo.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES.PETICION_INVALIDA);
      return;
    }
    const { usuarioId, nombre, tipo } = cuerpo.data;
    const resultado = crearZona(db, usuarioId, { nombre, tipo });
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES[resultado.code]);
      return;
    }
    res.status(201).json(resultado.zona);
  });

  return router;
}
