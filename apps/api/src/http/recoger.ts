import { Router } from 'express';
import { z } from 'zod';
import { recogerVehiculo } from '../application/recogida.js';
import type { Db } from '../infra/db.js';
import { enviarError } from './errores.js';

const ID = /^[A-Za-z0-9-]{1,20}$/;

// Sin autenticación real (E0): quien recoge llega en el cuerpo como usuarioId.
const Cuerpo = z.object({
  usuarioId: z.string().regex(ID),
  estacionId: z.string().regex(ID),
});

const MENSAJES = {
  ROL_NO_AUTORIZADO: 'Solo un OPERARIO puede recoger vehículos',
  NO_ENCONTRADO: 'Vehículo no encontrado',
  VEHICULO_NO_DISPONIBLE: 'Solo se puede recoger un vehículo que está fuera de estación',
  ESTACION_NO_OPERATIVA: 'La estación no existe o no está activa',
  ESTACION_LLENA: 'La estación no tiene docks libres',
  PETICION_INVALIDA: 'Hacen falta un usuario válido y una estación',
} as const;

export function recogerRouter(db: Db): Router {
  const router = Router();

  // US-11: POST /api/vehiculos/:id/recoger { usuarioId, estacionId } → 200 { id, estado, estacionId, zonaId } (CR1 C7).
  router.post('/vehiculos/:id/recoger', (req, res) => {
    const cuerpo = Cuerpo.safeParse(req.body);
    if (!cuerpo.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES.PETICION_INVALIDA);
      return;
    }
    // El rol se comprueba antes que la existencia del vehículo (design): un id imposible llega al caso de uso
    // y no se encuentra (404) solo si quien recoge es OPERARIO.
    const resultado = recogerVehiculo(db, req.params.id, cuerpo.data.usuarioId, cuerpo.data.estacionId);
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES[resultado.code]);
      return;
    }
    res.status(200).json(resultado.vehiculo);
  });

  return router;
}
