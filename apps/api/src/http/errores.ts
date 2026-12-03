import type { Response } from 'express';

// Estado HTTP de cada código de error, copiado del mapa de ADR-004 (docs/decisiones.md) y de ADR-009.
// Las rutas no escriben números a mano: responden con enviarError(res, code, message).
// Si un código no está aquí, falta en ADR-004: añádelo allí primero.
const ESTADO_HTTP = {
  PETICION_INVALIDA: 422,
  NO_ENCONTRADO: 404,
  INTERNAL_ERROR: 500,
  FUERA_DE_SERVICIO: 422,
  VEHICULO_NO_DISPONIBLE: 409,
  USUARIO_BLOQUEADO: 409,
  PRESTAMO_ACTIVO: 409,
  BATERIA_INSUFICIENTE: 409,
  RESERVA_CADUCADA: 409,
  NO_ES_TITULAR: 409,
  ESTACION_NO_OPERATIVA: 409,
  ESTACION_LLENA: 409,
  FECHA_NO_PERMITIDA: 422,
  BONO_YA_ACTIVO: 409,
  DESCRIPCION_INVALIDA: 422,
  TIPO_NO_APLICABLE: 422,
  INCIDENCIA_DUPLICADA: 409,
  LIMITE_INCIDENCIAS: 409,
  TRANSICION_INVALIDA: 409,
  ROL_NO_AUTORIZADO: 409,
  // CR1: HTTP propuesto en la spec de US-9 (pendiente de confirmar con un coach, ADR-004).
  DEVOLUCION_LIBRE_NO_PERMITIDA: 422,
  ZONA_PROHIBIDA: 409,
  DEVOLUCION_LIBRE_BLOQUEADA: 409,
  // CR2: HTTP propuesto en la spec de cada historia (pendiente de confirmar con un coach, ADR-004).
  CUPO_OPERARIO: 409,
  VEHICULOS_INSUFICIENTES: 422,
} as const;

export type CodigoError = keyof typeof ESTADO_HTTP;

export function enviarError(res: Response, code: CodigoError, message: string): void {
  res.status(ESTADO_HTTP[code]).json({ code, message });
}
