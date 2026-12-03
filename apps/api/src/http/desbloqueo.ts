import { Router } from 'express';
import { z } from 'zod';
import { desbloquearVehiculo } from '../application/desbloqueo.js';
import type { Db } from '../infra/db.js';
import { enviarError } from './errores.js';

// Sin autenticación real (E0): el usuario llega en el cuerpo.
const IdVehiculo = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);
const Cuerpo = z.object({ usuarioId: z.string().regex(/^[A-Za-z0-9-]{1,20}$/) });

const MENSAJES = {
  FUERA_DE_SERVICIO: 'Solo se puede desbloquear de 07:00 a 22:00',
  VEHICULO_NO_DISPONIBLE: 'El vehículo no está disponible',
  USUARIO_BLOQUEADO: 'El usuario está bloqueado por excesos de uso',
  PRESTAMO_ACTIVO: 'El usuario ya tiene una reserva o un préstamo en curso',
  BATERIA_INSUFICIENTE: 'El patinete no tiene batería suficiente',
  RESERVA_CADUCADA: 'La reserva ha caducado',
  NO_ENCONTRADO: 'Vehículo no encontrado',
  PETICION_INVALIDA: 'Falta un usuario válido',
} as const;

export function desbloqueoRouter(db: Db, ahora: () => Date): Router {
  const router = Router();

  // US-6: POST /api/vehiculos/:id/desbloquear { usuarioId } → 201 { prestamo }.
  router.post('/vehiculos/:id/desbloquear', (req, res) => {
    const cuerpo = Cuerpo.safeParse(req.body);
    if (!cuerpo.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES.PETICION_INVALIDA);
      return;
    }
    const id = IdVehiculo.safeParse(req.params.id);
    if (!id.success) {
      // Un id con formato imposible no puede existir (mismo criterio que /estaciones/:id).
      enviarError(res, 'NO_ENCONTRADO', MENSAJES.NO_ENCONTRADO);
      return;
    }

    const resultado = desbloquearVehiculo(db, id.data, cuerpo.data.usuarioId, ahora());
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES[resultado.code]);
      return;
    }
    res.status(201).json({ prestamo: resultado.prestamo });
  });

  return router;
}
