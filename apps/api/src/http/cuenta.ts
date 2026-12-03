import { Router } from 'express';
import { z } from 'zod';
import { consultarCuenta } from '../application/cuenta.js';
import type { Db } from '../infra/db.js';
import { enviarError } from './errores.js';

const IdUsuario = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);

// Sin autenticación real (E0): quien consulta llega en la query como usuarioId.
const Query = z.object({ usuarioId: IdUsuario });

const MENSAJES = {
  NO_ES_TITULAR: 'Solo el propio usuario puede consultar su cuenta',
  NO_ENCONTRADO: 'Usuario no encontrado',
  PETICION_INVALIDA: 'Falta un usuario válido',
} as const;

export function cuentaRouter(db: Db, ahora: () => Date): Router {
  const router = Router();

  // US-15: GET /api/usuarios/:id/cuenta?usuarioId=… → 200 { bloqueo: { hasta } | null, pagadoHoyCent }.
  router.get('/usuarios/:id/cuenta', (req, res) => {
    const query = Query.safeParse(req.query);
    if (!query.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES.PETICION_INVALIDA);
      return;
    }
    const titular = IdUsuario.safeParse(req.params.id);
    if (!titular.success) {
      // Un id con formato imposible no puede existir (mismo criterio que /estaciones/:id).
      enviarError(res, 'NO_ENCONTRADO', MENSAJES.NO_ENCONTRADO);
      return;
    }

    const resultado = consultarCuenta(db, titular.data, query.data.usuarioId, ahora());
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES[resultado.code]);
      return;
    }
    res.status(200).json(resultado.cuenta);
  });

  return router;
}
