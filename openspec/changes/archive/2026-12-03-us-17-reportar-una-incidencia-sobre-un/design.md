## Contexto

Primera historia de E4. Capas http → application → domain → infra (ADR-007); reloj `createApp({ db, ahora })`, como US-6.

## Decisiones

- **`domain/incidencias.ts`**: `validarReporte({ tipo, descripcion, vehiculo, existentes, now })` pura, devuelve el primer código que falla en el orden de la épica (R1, R2, R3, R4) o `null`; `gravedadDe(tipo)`.
- **R3**: duplicada si el mismo usuario tiene otra incidencia del mismo `tipo` y vehículo en `ABIERTA` o `EN_REPARACION`.
- **R4**: cuenta las incidencias del usuario con `creada_en` en el día natural de `now` (Europe/Madrid).
- **`http/incidencias.ts`**: `POST /vehiculos/:id/incidencias`, cuerpo validado con zod; `usuarioId` identifica a quien reporta.
- **Esquema**: `incidencia` en `infra/db.ts`, con las columnas del diccionario de datos en snake_case. Los estados son `ABIERTA`, `EN_REPARACION`, `RESUELTA`. US-18 a US-21 usan esta misma tabla.
