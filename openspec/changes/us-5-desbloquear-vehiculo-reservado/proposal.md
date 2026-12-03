## Why

Historia **[US-5] Desbloquear un vehículo reservado por mí** (issue #19, épica E2): el USUARIO inicia el préstamo del vehículo que reservó, en segundos, siempre que la reserva siga vigente.

## What Changes

- Amplía `POST /api/vehiculos/:id/desbloquear` (US-6) al caso `RESERVADO`: si lo reservó el propio usuario y sigue vigente, crea el préstamo `EN_CURSO` con código `BC-XXXX`, la reserva pasa a `CONSUMIDA` y el vehículo a `EN_USO`.
- E2 R2: un vehículo `RESERVADO` por otro usuario se rechaza con `VEHICULO_NO_DISPONIBLE`.
- E2 R6: una reserva con 10 minutos cumplidos (o más) se rechaza con 409 `RESERVA_CADUCADA`, haya corrido o no el proceso de mantenimiento (US-8). Si el proceso ya la caducó, el titular sigue recibiendo `RESERVA_CADUCADA` mientras nadie más use el vehículo.
- Reglas en el orden de la tabla de E2: R1, R2, R3, R4, R5 y R6.

## Capabilities

### New Capabilities
- `desbloqueo-reservado`: iniciar un préstamo desbloqueando el vehículo reservado por uno mismo.

### Modified Capabilities
(ninguna: la spec de `desbloqueo-vehiculos` de US-6 aún no está en `openspec/specs/`)

## Fuera de alcance

Desbloquear sin reserva y los errores genéricos de ADR-009 (vehículo inexistente, petición inválida), que son de US-6 (CA14, CA15); reservar (US-4); el proceso que caduca reservas (US-8).

## Dependencias

Comparte endpoint con US-6 y usa su esquema (`usuario`, `prestamo`, `reserva`, `sembrarE2`) y `createApp({ db, ahora })`. Al implementar hay que extender `validarDesbloqueo` de US-6, no duplicarlo.

## Preguntas abiertas

- E2 «Caduca» dice que, tras caducar, desbloquear devuelve `RESERVA_CADUCADA`, aunque el vehículo ya esté `DISPONIBLE`. La épica no dice cuánto dura ese aviso. Se asume: hasta que otro préstamo o reserva use el vehículo (design.md). Así, tras caducar, un tercero sí puede desbloquearlo (CA12).
- En US-5 el R4 ignora la reserva que se consume: solo cuentan un préstamo `EN_CURSO` del usuario o una reserva `ACTIVA` de otro vehículo.
