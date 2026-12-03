## Contexto

Extiende el alta de incidencias de US-17 y la devolución de US-7. Capas http → application → domain → infra (ADR-007); reloj `createApp({ db, ahora })`.

## Decisiones

- **`domain/incidencias.ts`**: `efectoGrave(vehiculo, prestamoEnCurso, reportero)` devuelve las acciones: vehículo `AVERIADO` (si `DISPONIBLE` o `RESERVADO`), reserva `ANULADA`, o nada si `EN_USO`.
- **Devolución**: `devolverVehiculo` (US-7) deja el vehículo `AVERIADO` si tiene alguna incidencia `GRAVE` sin resolver, y pone `importe_cent`/`recargo_cent` a 0 si el titular reportó una `GRAVE` con el préstamo `EN_CURSO` (compone con `cobrarPrestamo`, US-12).
- **Transacción**: efecto de la incidencia y cambio de reserva en una sola transacción.
- Los AVERIADO ya se rechazan en `validarReserva` y `validarDesbloqueo` por E2 R2; no se cambia.
- **AVERIADO en zona** (CA9, tras el rechazo del revisor en `docs/qa/us-18.md`): `devolverEnZona` (US-9, CR1) usa también `estadoTrasDevolver`. Con una `GRAVE` sin resolver, el patinete queda `AVERIADO` con `zona_id` de la zona y sin estación, en lugar de `FUERA_DE_ESTACION`, para que la recogida (US-11) no lo devuelva a servicio. El cobro de las dos devoluciones sale de un único camino (`cobroDeDevolucion`), así que E4 R7 deja el viaje a 0 y sin recargo, incluido el de devolución libre (CR1 C5).

## Riesgos

- **Limitación conocida (fuera de alcance):** al resolver la última `GRAVE` de un vehículo `AVERIADO` en zona, US-21 (E4 R11) lo pasa a `DISPONIBLE` sin estación. No se implementa aquí; queda para una historia o un CR que decida a dónde vuelve un vehículo reparado en zona.
