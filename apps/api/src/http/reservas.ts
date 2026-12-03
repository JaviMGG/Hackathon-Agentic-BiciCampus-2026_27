import { Router } from 'express';
import { z } from 'zod';
import { reservarVehiculo } from '../application/reservas.js';
import type { Db } from '../infra/db.js';
import { enviarError } from './errores.js';

// Sin autenticación real (E0): el usuario llega en el cuerpo, como en el desbloqueo (US-6).
const IdVehiculo = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);
const Cuerpo = z.object({ usuarioId: z.string().regex(/^[A-Za-z0-9-]{1,20}$/) });

const MENSAJES = {
  FUERA_DE_SERVICIO: 'Solo se puede reservar de 07:00 a 22:00',
  VEHICULO_NO_DISPONIBLE: 'El vehículo no está disponible',
  USUARIO_BLOQUEADO: 'El usuario está bloqueado por excesos de uso',
  PRESTAMO_ACTIVO: 'El usuario ya tiene una reserva o un préstamo en curso',
  BATERIA_INSUFICIENTE: 'El patinete no tiene batería suficiente',
  NO_ENCONTRADO: 'Vehículo no encontrado',
  PETICION_INVALIDA: 'Falta un usuario válido',
} as const;

export function reservasRouter(db: Db, ahora: () => Date): Router {
  const router = Router();

  // US-4: POST /api/vehiculos/:id/reservar { usuarioId } → 201 con la reserva creada.
  router.post('/vehiculos/:id/reservar', (req, res) => {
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

    const resultado = reservarVehiculo(db, id.data, cuerpo.data.usuarioId, ahora());
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES[resultado.code]);
      return;
    }
    res.status(201).json(resultado.reserva);
  });

  return router;
}
