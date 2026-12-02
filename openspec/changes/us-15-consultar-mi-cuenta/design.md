## Contexto

Lectura. `bloqueoActivo(excesos, now)` y `pagadoEnDia(cobros, dia)` ya existen como funciones puras. Capas http → application → domain → infra (ADR-007); reloj `createApp({ db, ahora })`.

## Decisiones

- **`http/cuenta.ts`**: `GET /usuarios/:id/cuenta`, `usuarioId` por query validado con zod; distinto de `:id` → 409 `NO_ES_TITULAR`.
- **Excesos**: `fin` de los préstamos `FINALIZADO` con `excedido = 1` del usuario, pasados a `bloqueoActivo`. `bloqueo.hasta` en ISO UTC.
- **Pagado hoy**: `pagadoEnDia` con `importe_cent` de los préstamos del usuario cuyo `fin` cae en el día natural de `now` (Europe/Madrid).
