import { Router } from 'express';
import { z } from 'zod';
import { asignarTarea, completarTareaOperario, consultarColaTareas } from '../application/tareas.js';
import type { Db } from '../infra/db.js';
import { enviarError } from './errores.js';

// Sin autenticación real (E0): el usuario llega como usuarioId (en la query o en el cuerpo), validado con zod (design).
const Id = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);
// Las tareas del proceso de rebalanceo tienen id `T-<uuid>` (US-23).
const IdTarea = z.string().regex(/^[A-Za-z0-9-]{1,64}$/);

const ConsultaCola = z.object({ usuarioId: Id });
const CuerpoTomar = z.object({ usuarioId: Id });

const MENSAJES_COLA = {
  ROL_NO_AUTORIZADO: 'Solo el operario puede consultar la cola de tareas',
  PETICION_INVALIDA: 'Falta un usuario válido',
} as const;

// Tope de vehículos por tarea completada (auditoría E4 #4): cada id cuesta una lectura antes de validar.
const MAX_VEHICULOS_TAREA = 16;

const MENSAJES_TOMAR = {
  ROL_NO_AUTORIZADO: 'Solo el operario puede tomar tareas',
  CUPO_OPERARIO: 'Ya tienes 3 tareas asignadas',
  NO_ENCONTRADO: 'No hay ninguna tarea pendiente con ese id',
  PETICION_INVALIDA: 'Falta un usuario válido',
} as const;

// POST /tareas/:id/completar (CR2 W8): REPONER con { origenId, vehiculoIds }, RETIRAR con { destinoId, vehiculoIds },
// RECOGER con { estacionId } y RECARGAR sin datos. Una lista vacía o ausente no es un cuerpo mal formado: es
// VEHICULOS_INSUFICIENTES (W9), lo decide el dominio.
const CuerpoCompletar = z.object({
  usuarioId: Id,
  origenId: Id.optional(),
  destinoId: Id.optional(),
  vehiculoIds: z
    .array(Id)
    .max(MAX_VEHICULOS_TAREA)
    .refine((ids) => new Set(ids).size === ids.length)
    .optional(),
  estacionId: Id.optional(),
});

const MENSAJES_COMPLETAR = {
  VEHICULOS_INSUFICIENTES: 'Hace falta al menos un vehículo',
  VEHICULO_NO_DISPONIBLE:
    'Los vehículos deben estar DISPONIBLE en la estación de origen (o FUERA_DE_ESTACION, si la tarea es recogerlo)',
  ESTACION_NO_OPERATIVA: 'La estación de destino no existe o no está activa',
  ESTACION_LLENA: 'La estación de destino no tiene docks libres para todos los vehículos',
  NO_ENCONTRADO: 'No tienes ninguna tarea asignada con ese id, o su vehículo no existe',
  PETICION_INVALIDA:
    'Faltan un usuario válido, la estación que pide el tipo de tarea o una lista de hasta 16 vehículos sin repetir',
  TIPO_NO_APLICABLE: 'Solo se puede recargar un patinete',
} as const;

export function tareasRouter(db: Db): Router {
  const router = Router();

  // US-26: GET /api/tareas?usuarioId=… → 200 [tarea] abiertas, por prioridad y antigüedad (CR2 W6).
  // Solo para el OPERARIO (ADR-015).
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

  // US-27: POST /api/tareas/:id/tomar { usuarioId } → 200 { tarea } ASIGNADA al operario (CR2 W7).
  router.post('/tareas/:id/tomar', (req, res) => {
    const cuerpo = CuerpoTomar.safeParse(req.body);
    if (!cuerpo.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES_TOMAR.PETICION_INVALIDA);
      return;
    }
    const id = IdTarea.safeParse(req.params.id);
    if (!id.success) {
      enviarError(res, 'NO_ENCONTRADO', MENSAJES_TOMAR.NO_ENCONTRADO);
      return;
    }
    const resultado = asignarTarea(db, id.data, cuerpo.data.usuarioId);
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES_TOMAR[resultado.code]);
      return;
    }
    res.status(200).json({ tarea: resultado.tarea });
  });

  return router;
}

/** Rutas de tareas que usan la hora (hechaEn): solo con reloj inyectado (ADR-007). */
export function completarTareasRouter(db: Db, ahora: () => Date): Router {
  const router = Router();

  // US-28 y US-29: POST /api/tareas/:id/completar { usuarioId, … } → 200 { tarea } HECHA (CR2 W8–W9).
  router.post('/tareas/:id/completar', (req, res) => {
    const cuerpo = CuerpoCompletar.safeParse(req.body);
    if (!cuerpo.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES_COMPLETAR.PETICION_INVALIDA);
      return;
    }
    const id = IdTarea.safeParse(req.params.id);
    if (!id.success) {
      enviarError(res, 'NO_ENCONTRADO', MENSAJES_COMPLETAR.NO_ENCONTRADO);
      return;
    }
    const { usuarioId, ...datos } = cuerpo.data;
    const resultado = completarTareaOperario(db, id.data, usuarioId, datos, ahora());
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES_COMPLETAR[resultado.code]);
      return;
    }
    res.status(200).json({ tarea: resultado.tarea });
  });

  return router;
}
