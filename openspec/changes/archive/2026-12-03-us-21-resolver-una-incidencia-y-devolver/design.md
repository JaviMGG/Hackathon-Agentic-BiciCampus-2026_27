## Contexto

Amplía el cambio de estado de US-20 con los efectos de `RESUELTA`. Capas http → application → domain → infra (ADR-007); reloj `createApp({ db, ahora })`.

## Decisiones

- **`domain/incidencias.ts`**: `efectoResolver(vehiculo, incidencia, otrasIncidencias)` pura: devuelve `{ vehiculoEstado?, bateria? }`. Vuelve a `DISPONIBLE` solo si `vehiculo.estado = AVERIADO` y ninguna otra incidencia `GRAVE` del vehículo está `ABIERTA` o `EN_REPARACION`; `BATERIA` ⇒ `bateria = 100`.
- **application**: lee la incidencia, aplica `validarTransicion` (US-20), `efectoResolver` y escribe `resuelta_en`, estado del vehículo y batería en una transacción.
- No se mueve el vehículo de estación: conserva `estacion_id`.
