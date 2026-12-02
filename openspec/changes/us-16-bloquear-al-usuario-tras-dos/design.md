## Contexto

La regla pura `bloqueoActivo(excesos: Date[], now: Date)` ya existe y tiene su test de tabla. Falta cablearla en el desbloqueo. Capas http → application → domain → infra (ADR-007); reloj `createApp({ db, ahora })`.

## Decisiones

- **application**: al desbloquear, leer `fin` de los préstamos `FINALIZADO` y `excedido = 1` del usuario, llamar a `bloqueoActivo(excesos, now)` y pasar el resultado a `validarDesbloqueo` (US-6), que devuelve `USUARIO_BLOQUEADO` si no es null.
- **Orden de reglas**: el de la tabla de E2 (R3 antes que R4 y siguientes); no cambia.
- Sin lectura del reloj en el dominio.
