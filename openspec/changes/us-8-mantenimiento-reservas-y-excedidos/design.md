## Contexto

Historia técnica de E2 (ADR-008). Comparte con US-6 y US-7 el esquema (`usuario`, `prestamo`, `reserva`), `sembrarE2` y el reloj inyectable `createApp({ db, ahora })`. Capas http → application → domain → infra (ADR-007).

## Decisiones

- **Endpoint**: `POST /api/mantenimiento/ejecutar`, sin cuerpo. El handler llama a `ahora()` una vez y pasa `now` al dominio. Éxito: 200 `{ reservasCaducadas, prestamosExcedidos }`.
- **`domain/reserva.ts`** ya tiene `reservaCaducada(expiraEn, now)` (`now >= expiraEn`) y `expiraReserva`; se reutilizan. Se añade en `domain/cobro.ts` o en un módulo nuevo `domain/mantenimiento.ts` la función pura `prestamoExcedido(inicio, now)`: duración real mayor de 4 h.
- **`application/mantenimiento.ts`**: en una transacción de better-sqlite3 lee las reservas `ACTIVA` y los préstamos `EN_CURSO` con `excedido = 0`, filtra con las funciones puras y aplica los cambios: reserva → `CADUCADA` y vehículo → `DISPONIBLE`; préstamo → `excedido = 1`. Los contadores salen de las filas realmente cambiadas.
- **Idempotencia**: solo se consideran las reservas `ACTIVA` y los préstamos con `excedido = 0`, así que una segunda ejecución no cuenta nada.
- **Fechas**: ISO 8601 UTC en la base. `expira_en` ya se guarda al crear la reserva (`creada_en` + 10 min).

## Riesgos

- El esquema y `ahora` vienen de US-6; si se fusiona con otra forma, hay que alinear antes de implementar.
- Una reserva `ACTIVA` cuyo vehículo ya no esté `RESERVADO` sería un dato incoherente; el proceso solo cambia el estado de la reserva y deja `DISPONIBLE` el vehículo si seguía `RESERVADO`.
