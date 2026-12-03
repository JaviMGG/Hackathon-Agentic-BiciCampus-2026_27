import { Router } from 'express';
import { z } from 'zod';
import { contratarBonoDeUsuario } from '../application/bonos.js';
import type { Db } from '../infra/db.js';
import { enviarError } from './errores.js';

const IdUsuario = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);

/** Día natural `YYYY-MM-DD` que existe en el calendario (rechaza 2026-02-30). */
const Dia = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((d) => {
    const t = new Date(`${d}T00:00:00Z`);
    return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d;
  });

// Sin autenticación real (E0): quien contrata llega en el cuerpo como usuarioId.
const Cuerpo = z.object({
  usuarioId: IdUsuario,
  tipo: z.enum(['BASICO', 'PLUS']),
  desde: Dia,
});

const MENSAJES = {
  FECHA_NO_PERMITIDA: 'La fecha de inicio del bono debe estar entre hoy y 60 días después',
  BONO_YA_ACTIVO: 'Ya hay un bono vigente o solapado en esas fechas',
  NO_ES_TITULAR: 'Solo el propio usuario puede contratar su bono',
  NO_ENCONTRADO: 'Usuario no encontrado',
  PETICION_INVALIDA: 'Hacen falta un usuario válido, un tipo BASICO o PLUS y una fecha YYYY-MM-DD',
} as const;

export function bonosRouter(db: Db, ahora: () => Date): Router {
  const router = Router();

  // US-14: POST /api/usuarios/:id/bonos { usuarioId, tipo, desde } → 201 { bono }.
  router.post('/usuarios/:id/bonos', (req, res) => {
    const cuerpo = Cuerpo.safeParse(req.body);
    if (!cuerpo.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES.PETICION_INVALIDA);
      return;
    }
    const titular = IdUsuario.safeParse(req.params.id);
    if (!titular.success) {
      // Un id con formato imposible no puede existir (mismo criterio que /estaciones/:id).
      enviarError(res, 'NO_ENCONTRADO', MENSAJES.NO_ENCONTRADO);
      return;
    }

    const { usuarioId, tipo, desde } = cuerpo.data;
    const resultado = contratarBonoDeUsuario(db, titular.data, usuarioId, { tipo, desde }, ahora());
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES[resultado.code]);
      return;
    }
    res.status(201).json({ bono: resultado.bono });
  });

  return router;
}
