import { Router } from 'express';
import { z } from 'zod';
import { consultarColaTareas } from '../application/tareas.js';
import type { Db } from '../infra/db.js';
import { enviarError } from './errores.js';

// Sin autenticación real (E0): quien consulta llega en la query como usuarioId.
const Id = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);

const ConsultaCola = z.object({ usuarioId: Id });

const MENSAJES_COLA = {
  ROL_NO_AUTORIZADO: 'Solo el operario puede ver la cola de tareas',
  PETICION_INVALIDA: 'Falta un usuario válido',
} as const;

export function tareasRouter(db: Db): Router {
  const router = Router();

  // US-26: GET /api/tareas?usuarioId=… → 200 [tarea] abiertas, por prioridad y antigüedad (CR2 W6).
  router.get('/tareas', (req, res) => {
    const consulta = ConsultaCola.safeParse(req.query);
    if (!consulta.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES_COLA.PETICION_INVALIDA);
      return;
    }
    const resultado = consultarColaTareas(db, consulta.data.usuarioId);
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES_COLA[resultado.code]);
      return;
    }
    res.status(200).json(resultado.tareas);
  });

  return router;
}
