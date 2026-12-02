## Contexto

Extiende el alta de incidencias de US-17 y la devolución de US-7. Capas http → application → domain → infra (ADR-007); reloj `createApp({ db, ahora })`.

## Decisiones

- **`domain/incidencias.ts`**: `efectoGrave(vehiculo, prestamoEnCurso, reportero)` devuelve las acciones: vehículo `AVERIADO` (si `DISPONIBLE` o `RESERVADO`), reserva `ANULADA`, o nada si `EN_USO`.
- **Devolución**: `devolverVehiculo` (US-7) deja el vehículo `AVERIADO` si tiene alguna incidencia `GRAVE` sin resolver, y pone `importe_cent`/`recargo_cent` a 0 si el titular reportó una `GRAVE` con el préstamo `EN_CURSO` (compone con `cobrarPrestamo`, US-12).
- **Transacción**: efecto de la incidencia y cambio de reserva en una sola transacción.
- Los AVERIADO ya se rechazan en `validarReserva` y `validarDesbloqueo` por E2 R2; no se cambia.
