import { Router } from 'express';
import { z } from 'zod';
import { consultarPanel } from '../application/panel.js';
import type { Db } from '../infra/db.js';
import { enviarError } from './errores.js';

// Sin autenticación real (E0): quien consulta llega en la query como usuarioId.
const ConsultaPanel = z.object({ usuarioId: z.string().regex(/^[A-Za-z0-9-]{1,20}$/) });

const MENSAJES = {
  ROL_NO_AUTORIZADO: 'Solo el gestor puede ver el panel de flota',
  PETICION_INVALIDA: 'Falta un usuario válido',
} as const;

export function panelRouter(db: Db, ahora: () => Date): Router {
  const router = Router();

  // US-22: GET /api/panel?usuarioId=… → 200 { disponibilidadPct, …, tiempoMedioResolucionMin } (solo GESTOR).
  router.get('/panel', (req, res) => {
    const consulta = ConsultaPanel.safeParse(req.query);
    if (!consulta.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES.PETICION_INVALIDA);
      return;
    }
    const resultado = consultarPanel(db, consulta.data.usuarioId, ahora());
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES[resultado.code]);
      return;
    }
    res.status(200).json(resultado.panel);
  });

  return router;
}
