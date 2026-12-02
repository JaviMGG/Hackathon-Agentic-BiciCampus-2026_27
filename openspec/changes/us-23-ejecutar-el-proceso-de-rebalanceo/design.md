## Contexto

Primera historia de CR2. Capas http → application → domain → infra (ADR-007). Reutiliza esquema y semilla de E1.

## Decisiones

- **`domain/rebalanceo.ts`**: función pura `planificarRebalanceo(estado, now)` → `{ ejecutado, crear, cancelar }`. La hora se evalúa en Europe/Madrid, 07:00 ≤ hora ≤ 22:00 (22:00 incluida, 22:01 fuera). Sin reloj interno.
- **Idempotencia (W5)**: clave tipo + estación (REPONER/RETIRAR) o tipo + vehículo (RECOGER/RECARGAR); basta una tarea abierta (`PENDIENTE` o `ASIGNADA`) para no crear otra. `HECHA` y `CANCELADA` no cuentan.
- **Cancelación (W10)**: una `PENDIENTE` cuya condición ya no se cumple pasa a `CANCELADA`; `ASIGNADA` intacta.
- **Tabla `tarea`** (creada en `infra/db.ts`): `id, tipo, estacion_id, vehiculo_id, cantidad, prioridad, estado, asignada_a, creada_en, hecha_en`; columnas en snake_case según el diccionario de CR2. Los tests la consultan directamente porque la cola es US-26.
- **`http/rebalanceo.ts`**: `POST /rebalanceo` sin cuerpo; responde 200 `{ ejecutado, creadas, canceladas }`.
- **Reloj**: `createApp({ db, ahora })`, con `ahora` por defecto `() => new Date()` solo en `server.ts`.

## Riesgos

- W2–W4 se implementan en US-24 y US-25; hasta entonces el proceso solo genera la condición de REPONER que necesitan los criterios.
