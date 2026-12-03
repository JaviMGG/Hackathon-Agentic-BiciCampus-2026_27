## Contexto

Segunda historia de E2 que escribe estado. Comparte con US-6 el esquema (`usuario`, `prestamo`, `reserva`), la semilla `sembrarE2` y el reloj inyectable en `createApp({ db, ahora })`. Capas http → application → domain → infra (ADR-007); la hora llega como parámetro (`now: Date`).

## Decisiones

- **Endpoint**: `POST /api/prestamos/:id/devolver` con `{ usuarioId, estacionId }` validado con zod; `:id` es el `id` del préstamo, no el código `BC-XXXX`. Cuerpo inválido o usuario inexistente → 422 `PETICION_INVALIDA`; préstamo inexistente → 404 `NO_ENCONTRADO` (ADR-009). Éxito: 200 `{ prestamo: { id, estado, minutos, excedido, estacionDestinoId, inicio, fin } }`.
- **Orden de comprobación**: cuerpo (422) → préstamo (404) → R7 → R8 → R9, según la tabla de E2.
- **`domain/devolucion.ts`**: funciones puras:
  - `validarDevolucion({ prestamo, usuarioId, estacion, ocupados })`: primer error de R7, R8, R9 o `null`. `estacion` es `null` si no existe; inactiva o inexistente → `ESTACION_NO_OPERATIVA`; `ocupados >= capacidad` → `ESTACION_LLENA`.
  - `cerrarPrestamo({ inicio, now })`: `minutos = ⌈(now − inicio) / 60 s⌉` y `excedido = (now − inicio) > 4 h` con la duración real.
  - `bateriaTrasDevolver(bateria, minutos)`: `null` se queda en `null`; si no, `max(0, bateria − ⌊minutos / 3⌋)`.
- **Docks ocupados**: vehículos con `estacion_id` igual a la estación. El vehículo devuelto está `EN_USO` sin estación, así que no cuenta.
- **`application/devolucion.ts`**: en una transacción de better-sqlite3 actualiza el préstamo (`FINALIZADO`, `fin`, `estacion_destino_id`, `minutos`, `excedido`) y el vehículo (`DISPONIBLE`, `estacion_id`, batería).
- **Sin comprobar horario**: devolver no tiene R1 (E2: «cualquier préstamo se puede devolver»).
- **Fechas**: ISO 8601 UTC en la base; los minutos se calculan con milisegundos.

## Riesgos

- Si US-6 se fusiona con un esquema distinto, hay que alinear nombres de columnas antes de implementar.
- Un préstamo ya `FINALIZADO`: la guarda va antes de R8–R9 y fuera de la transacción. Si no estuviera, una segunda devolución recalcularía `fin` y `minutos` y movería un vehículo que quizá ya usa otra persona. El código es 404 `NO_ENCONTRADO` (ADR-011, CA20).
