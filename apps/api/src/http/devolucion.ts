import { Router } from 'express';
import { z } from 'zod';
import { devolverVehiculo } from '../application/devolucion.js';
import type { Db } from '../infra/db.js';
import { enviarError } from './errores.js';

// Sin autenticación real (E0): el usuario llega en el cuerpo, como en US-6.
// El id del préstamo es un UUID (US-6), no el código BC-XXXX.
const IdPrestamo = z.string().regex(/^[A-Za-z0-9-]{1,64}$/);
const Id = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);
// CR1 C2: se devuelve en una estación (`estacionId`) o en una zona libre (`zonaId`), nunca en las dos ni en ninguna.
const Cuerpo = z
  .object({ usuarioId: Id, estacionId: Id.optional(), zonaId: Id.optional() })
  .refine((c) => (c.estacionId === undefined) !== (c.zonaId === undefined));

const MENSAJES = {
  NO_ES_TITULAR: 'Solo el titular del préstamo puede devolver el vehículo',
  ESTACION_NO_OPERATIVA: 'La estación no existe o no está operativa',
  ESTACION_LLENA: 'La estación no tiene docks libres',
  NO_ENCONTRADO: 'No hay ningún préstamo en curso con ese id',
  PETICION_INVALIDA: 'Hacen falta un usuario válido y una estación o una zona',
} as const;

export function devolucionRouter(db: Db, ahora: () => Date): Router {
  const router = Router();

  // US-7: POST /api/prestamos/:id/devolver { usuarioId, estacionId } → 200 { prestamo }.
  router.post('/prestamos/:id/devolver', (req, res) => {
    const cuerpo = Cuerpo.safeParse(req.body);
    if (!cuerpo.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES.PETICION_INVALIDA);
      return;
    }
    if (cuerpo.data.estacionId === undefined) {
      // La devolución en zona libre (CR1) es de US-9.
      enviarError(res, 'PETICION_INVALIDA', 'La devolución en una zona libre todavía no está disponible');
      return;
    }
    const id = IdPrestamo.safeParse(req.params.id);
    if (!id.success) {
      enviarError(res, 'NO_ENCONTRADO', MENSAJES.NO_ENCONTRADO);
      return;
    }

    const resultado = devolverVehiculo(db, id.data, cuerpo.data.usuarioId, cuerpo.data.estacionId, ahora());
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES[resultado.code]);
      return;
    }
    res.status(200).json({ prestamo: resultado.prestamo });
  });

  return router;
}
