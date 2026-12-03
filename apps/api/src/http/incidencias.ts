import { Router } from 'express';
import { z } from 'zod';
import { cambiarEstadoIncidencia, consultarCola, reportarIncidencia } from '../application/incidencias.js';
import { ESTADOS_INCIDENCIA, TIPOS_INCIDENCIA } from '../domain/incidencias.js';
import type { Db } from '../infra/db.js';
import { enviarError } from './errores.js';

// Sin autenticación real (E0): quien reporta llega en el cuerpo como usuarioId.
const Id = z.string().regex(/^[A-Za-z0-9-]{1,20}$/);
// Una descripción que falta, es null o no es texto es DESCRIPCION_INVALIDA (E4 R1, obligatoria; ADR-009: manda
// el código de la épica), no un cuerpo mal formado: aquí se deja pasar como undefined y la rechaza el dominio.
const CuerpoReporte = z.object({
  usuarioId: Id,
  tipo: z.enum(TIPOS_INCIDENCIA),
  descripcion: z.string().optional().catch(undefined),
});

// GET /incidencias: quien consulta (usuarioId) y, opcional, el estado por el que filtrar.
const ConsultaCola = z.object({
  usuarioId: Id,
  estado: z.enum(ESTADOS_INCIDENCIA).optional(),
});

const MENSAJES_COLA = {
  ROL_NO_AUTORIZADO: 'Solo el operario puede ver la cola de incidencias',
  PETICION_INVALIDA: 'Faltan un usuario válido o el estado no es ABIERTA, EN_REPARACION ni RESUELTA',
} as const;

// PATCH /incidencias/:id: quien cambia el estado (usuarioId) y el estado nuevo. El id es un UUID o el de la semilla.
const IdIncidencia = z.string().regex(/^[A-Za-z0-9-]{1,64}$/);
const CuerpoCambioEstado = z.object({
  usuarioId: Id,
  estado: z.enum(ESTADOS_INCIDENCIA),
});

const MENSAJES_ESTADO = {
  ROL_NO_AUTORIZADO: 'Solo el operario puede cambiar el estado de una incidencia',
  TRANSICION_INVALIDA: 'Una incidencia solo avanza de ABIERTA a EN_REPARACION y de EN_REPARACION a RESUELTA',
  NO_ENCONTRADO: 'Incidencia no encontrada',
  PETICION_INVALIDA: 'Faltan un usuario válido o el estado no es ABIERTA, EN_REPARACION ni RESUELTA',
} as const;

const MENSAJES = {
  DESCRIPCION_INVALIDA: 'La descripción debe tener entre 5 y 200 caracteres',
  TIPO_NO_APLICABLE: 'BATERIA solo se puede reportar sobre un patinete',
  INCIDENCIA_DUPLICADA: 'Ya tienes una incidencia de ese tipo sin resolver sobre este vehículo',
  LIMITE_INCIDENCIAS: 'Has alcanzado el máximo de 5 incidencias por día',
  NO_ENCONTRADO: 'Vehículo no encontrado',
  PETICION_INVALIDA: 'Faltan un usuario válido o un tipo de incidencia válido',
} as const;

export function incidenciasRouter(db: Db, ahora: () => Date): Router {
  const router = Router();

  // US-17: POST /api/vehiculos/:id/incidencias { usuarioId, tipo, descripcion } → 201 { incidencia }.
  router.post('/vehiculos/:id/incidencias', (req, res) => {
    const cuerpo = CuerpoReporte.safeParse(req.body);
    if (!cuerpo.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES.PETICION_INVALIDA);
      return;
    }
    const id = Id.safeParse(req.params.id);
    if (!id.success) {
      // Un id con formato imposible no puede existir (mismo criterio que /vehiculos/:id/desbloquear).
      enviarError(res, 'NO_ENCONTRADO', MENSAJES.NO_ENCONTRADO);
      return;
    }

    const resultado = reportarIncidencia(db, id.data, cuerpo.data, ahora());
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES[resultado.code]);
      return;
    }
    res.status(201).json({ incidencia: resultado.incidencia });
  });

  // US-19: GET /api/incidencias?usuarioId=…&estado=… → 200 [incidencia] (solo OPERARIO, E4 R8; orden de R10).
  router.get('/incidencias', (req, res) => {
    const consulta = ConsultaCola.safeParse(req.query);
    if (!consulta.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES_COLA.PETICION_INVALIDA);
      return;
    }
    const resultado = consultarCola(db, consulta.data.usuarioId, consulta.data.estado);
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES_COLA[resultado.code]);
      return;
    }
    res.status(200).json(resultado.incidencias);
  });

  // US-20: PATCH /api/incidencias/:id { usuarioId, estado } → 200 { incidencia } (solo OPERARIO, E4 R8; ciclo de R9).
  // US-21: pasar a RESUELTA guarda resueltaEn con el reloj inyectado y devuelve el vehículo a servicio (E4 R11).
  router.patch('/incidencias/:id', (req, res) => {
    const cuerpo = CuerpoCambioEstado.safeParse(req.body);
    if (!cuerpo.success) {
      enviarError(res, 'PETICION_INVALIDA', MENSAJES_ESTADO.PETICION_INVALIDA);
      return;
    }
    const id = IdIncidencia.safeParse(req.params.id);
    if (!id.success) {
      enviarError(res, 'NO_ENCONTRADO', MENSAJES_ESTADO.NO_ENCONTRADO);
      return;
    }
    const resultado = cambiarEstadoIncidencia(db, id.data, cuerpo.data.usuarioId, cuerpo.data.estado, ahora());
    if (!resultado.ok) {
      enviarError(res, resultado.code, MENSAJES_ESTADO[resultado.code]);
      return;
    }
    res.status(200).json({ incidencia: resultado.incidencia });
  });

  return router;
}
