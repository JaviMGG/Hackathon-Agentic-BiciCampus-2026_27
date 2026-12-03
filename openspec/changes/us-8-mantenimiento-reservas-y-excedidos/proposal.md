## Why

Historia técnica **[US-8] Caducar reservas y marcar préstamos excedidos** (issue #22, épica E2, ADR-008): un proceso de mantenimiento sin acción directa del usuario libera las reservas que caducan y marca los préstamos que superan 4 h mientras siguen en curso, para que el vehículo vuelva a estar disponible y el exceso quede registrado a tiempo.

## What Changes

- Nuevo endpoint `POST /api/mantenimiento/ejecutar`, sin cuerpo. Usa el reloj inyectable (`ahora`) y no hay cron externo (E2 R12).
- E2 R6: toda reserva `ACTIVA` con `now >= expira_en` (10 minutos desde `creada_en`) pasa a `CADUCADA` y su vehículo vuelve a `DISPONIBLE`. Una reserva `CONSUMIDA` no se toca.
- E2 R12: todo préstamo `EN_CURSO` con duración mayor de 4 h pasa a `excedido = true` y sigue `EN_CURSO`.
- Respuesta 200 `{ reservasCaducadas, prestamosExcedidos }` con lo que ha cambiado en esa ejecución; una segunda ejecución no repite el trabajo.

## Capabilities

### New Capabilities
- `mantenimiento-prestamos`: proceso que caduca reservas y marca préstamos excedidos.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Reservar (US-4), desbloquear una reserva caducada con `RESERVA_CADUCADA` (US-5), devolver y marcar `excedido` al devolver (US-7), y el recargo y la penalización por exceso (E3).

## Dependencias

Usa el esquema de US-6: tablas `usuario`, `prestamo` y `reserva`, `sembrarE2` y `createApp({ db, ahora })`. Si US-6 aún no está fusionada al implementar, se crean aquí con la misma forma.

## Preguntas abiertas

- La épica dice «endpoint o tarea»: se elige endpoint, para poder ejercitarlo con Supertest y el reloj fijo.
- El límite de la reserva sigue `domain/reserva.ts`: a los 10 minutos justos ya está caducada (CA5).
- E2 R12 no define el estado de un préstamo ya `FINALIZADO`: el proceso solo mira los `EN_CURSO`.
