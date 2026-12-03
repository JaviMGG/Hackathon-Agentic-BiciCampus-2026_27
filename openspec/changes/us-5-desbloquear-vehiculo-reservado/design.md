## Contexto

Amplía el desbloqueo de US-6 (mismo endpoint `POST /api/vehiculos/:id/desbloquear`, mismo `usuarioId` en el cuerpo, mismo esquema y `createApp({ db, ahora })`) al caso de un vehículo reservado. Capas http → application → domain → infra (ADR-007); la hora llega como parámetro (`now: Date`).

## Decisiones

- **Una sola función de dominio**: `validarDesbloqueo` (US-6) recibe además la reserva relevante y devuelve el primer error de R1…R6. No se crea una segunda ruta ni una segunda validación.
- **Reserva relevante** del usuario `u` para el vehículo `v`: la reserva más reciente de `v` (por `creada_en`) con `usuario_id = u`, siempre que sea `ACTIVA`, o `CADUCADA` sin ningún préstamo de `v` iniciado después de `creada_en`. Si no hay, el vehículo se trata con las reglas de US-6.
- **R2**: el vehículo debe estar `DISPONIBLE`, o `RESERVADO` con reserva `ACTIVA` del propio usuario, o `DISPONIBLE` con reserva relevante `CADUCADA` del propio usuario (da R6). Un `RESERVADO` por otro usuario → `VEHICULO_NO_DISPONIBLE`.
- **R4**: cuenta un préstamo `EN_CURSO` del usuario o una reserva `ACTIVA` de otro vehículo; la reserva que se desbloquea no cuenta.
- **R6**: `reservaCaducada(expiraEn, now)` de `domain/reserva.ts` (`now >= expiraEn`). Se evalúa en último lugar, tras R5, y vale también si el proceso de mantenimiento no ha corrido. El rechazo no escribe nada.
- **Éxito**: en una transacción, la reserva pasa a `CONSUMIDA`, se crea el préstamo y el vehículo pasa a `EN_USO` (como en US-6).
- **CA12**: con la reserva `CADUCADA` y el vehículo `DISPONIBLE`, un usuario distinto del titular no tiene reserva relevante y se aplican las reglas de US-6.

## Riesgos

- Si US-6 se fusiona con otra forma de `validarDesbloqueo`, hay que alinear antes de implementar.
- El aviso `RESERVA_CADUCADA` tras el proceso de mantenimiento depende de una regla que la épica no precisa (ver propuesta).
