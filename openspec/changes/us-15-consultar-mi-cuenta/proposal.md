## Why

Historia **[US-15] Consultar mi cuenta** (issue #43, épica E3): el USUARIO ve su bloqueo, la fecha en que termina y lo que lleva pagado hoy.

## What Changes

- Nuevo endpoint `GET /api/usuarios/:id/cuenta?usuarioId=…` con `{ bloqueo: { hasta } | null, pagadoHoyCent }`.
- El bloqueo sale de `bloqueoActivo` (E3 R5, `domain/penalizacion.ts`); lo pagado hoy, de `pagadoEnDia` (US-12).
- Solo el titular (E3 R8): 409 `NO_ES_TITULAR`.
- Reglas cubiertas: E3 R8 y R9.

## Capabilities

### New Capabilities
- `mi-cuenta`: consulta de bloqueo y gasto del día del propio usuario.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Historial de viajes del wireframe, bono vigente y aviso de «1 exceso» (no hay regla ni criterio), contratar bono (US-14) y el cálculo del bloqueo en el desbloqueo (US-16).

## Preguntas abiertas

- «Total pagado hoy» (R9): se toma como lo que cuenta para el tope diario (importe sin recargo), por el wireframe «5,00 € de 6,00 €». Confirmar si debe incluir el recargo.
- El instante de cada exceso se toma del `fin` del préstamo `excedido` finalizado; un préstamo marcado por mantenimiento y aún en curso no tiene `fin` y no se tiene en cuenta (consistente con US-16).
- Identidad: `usuarioId` en la query (sin login, E0); `NO_ES_TITULAR` 409 (ADR-004).
- Dependencias: `sembrarE2` y `createApp({ db, ahora })` de US-6; tabla `prestamo` con `importe_cent` y `recargo_cent` (E3).
