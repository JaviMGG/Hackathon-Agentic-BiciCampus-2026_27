import { Router } from 'express';
import { z } from 'zod';
import { devolverEnZona, devolverVehiculo } from '../application/devolucion.js';
import type { Db } from '../infra/db.js';
import { enviarError } from './errores.js';

// Sin autenticación real (E0): el usuario llega en el cuerpo, como en US-6.
// El id del préstamo es un UUID (US-6), no el código BC-XXXX.
const IdPrestamo = z.string().regex(/^[A-Za-z0-9-]{1,64}$/);
const Id = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);
// CR1 C2: se devuelve en una estación (`estacionId`) o en una zona libre (`zonaId`), nunca en las dos ni en ninguna.
// La unión estrecha el tipo: con zona, `zonaId` es string; sin ella, `estacionId` es string (sin aserciones).
const Cuerpo = z.union([
  z.object({ usuarioId: Id, estacionId: Id, zonaId: z.undefined().optional() }),
  z.object({ usuarioId: Id, estacionId: z.undefined().optional(), zonaId: Id }),
]);

const MENSAJES = {
  NO_ES_TITULAR: 'Solo el titular del préstamo puede devolver el vehículo',
  ESTACION_NO_OPERATIVA: 'La estación no existe o no está operativa',
  ESTACION_LLENA: 'La estación no tiene docks libres',
  NO_ENCONTRADO: 'No hay ningún préstamo en curso con ese id',
  DEVOLUCION_LIBRE_NO_PERMITIDA: 'Solo los patinetes se pueden devolver en una zona libre',
  ZONA_PROHIBIDA: 'No se puede dejar el vehículo en una zona prohibida',
  DEVOLUCION_LIBRE_BLOQUEADA: 'Ya has hecho 3 devoluciones libres en los últimos 7 días',
  PETICION_INVALIDA: 'Hacen falta un usuario válido y una estación o una zona',
} as const;

// En la devolución libre, un 404 puede ser del préstamo o de la zona (CR1: zona inexistente → NO_ENCONTRADO, ADR-009).
const MENSAJES_LIBRE = { ...MENSAJES, NO_ENCONTRADO: 'No hay ningún préstamo en curso con ese id o la zona no existe' } as const;

export function devolucionRouter(db: Db, ahora: () => Date): Router {
  const router = Router();

  // US-7: POST /api/prestamos/:id/devolver { usuarioId, estacionId } → 200 { prestamo }.
  // US-9: con { usuarioId, zonaId } es una devolución libre (CR1 C2–C6) → 200 { prestamo } con su cobro.
  router.post('/prestamos/:id/devolver', (req, res) => {
    const cuerpo = Cuerpo.safeParse(req.body);
    if (!cuerpo.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES.PETICION_INVALIDA);
      return;
    }
    const id = IdPrestamo.safeParse(req.params.id);
    if (!id.success) {
      enviarError(res, 'NO_ENCONTRADO', MENSAJES.NO_ENCONTRADO);
      return;
    }

    const datos = cuerpo.data;
    if (datos.zonaId !== undefined) {
      const libre = devolverEnZona(db, id.data, datos.usuarioId, datos.zonaId, ahora());
      if (!libre.ok) {
        enviarError(res, libre.code, MENSAJES_LIBRE[libre.code]);
        return;
      }
      res.status(200).json({ prestamo: libre.prestamo });
      return;
    }

    const resultado = devolverVehiculo(db, id.data, datos.usuarioId, datos.estacionId, ahora());
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES[resultado.code]);
      return;
    }
    res.status(200).json({ prestamo: resultado.prestamo });
  });

  return router;
}
