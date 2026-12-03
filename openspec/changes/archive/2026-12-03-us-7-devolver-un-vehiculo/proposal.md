## Why

Historia **[US-7] Devolver un vehículo** (issue #21, épica E2, modificada por CR1): el USUARIO termina su préstamo devolviendo el vehículo en una estación con un dock libre.

## What Changes

- Nuevo endpoint `POST /api/prestamos/:id/devolver` con `{ usuarioId, estacionId }`.
- Reglas en el orden de la tabla de E2: R7 (solo el titular), R8 (estación existente y activa), R9 (al menos un dock libre).
- Al devolver (R10): el préstamo pasa a `FINALIZADO` con `fin`, `estacionDestinoId` y `minutos` (redondeo hacia arriba); el vehículo vuelve a `DISPONIBLE` en esa estación. Se puede devolver a cualquier hora.
- R11: un patinete pierde `⌊minutos / 3⌋` puntos de batería, con mínimo 0; la bici no cambia.
- R12: un préstamo de más de 4 h se marca `excedido = true`.
- CR1 C2 (CA15): devolver con `estacionId` sigue funcionando. El cuerpo admite `{ zonaId }` en lugar de `{ estacionId }`, pero esa devolución libre es de US-9: aquí solo se rechaza con 422 un cuerpo que no trae ni estación ni zona.
- Códigos genéricos de ADR-009: préstamo inexistente → 404 `NO_ENCONTRADO` (y, por ADR-011, el titular que devuelve un préstamo que ya no está `EN_CURSO`, CA20); petición sin usuario válido, o sin estación ni zona → 422 `PETICION_INVALIDA`.

## Capabilities

### New Capabilities
- `devolucion-vehiculos`: cerrar un préstamo devolviendo el vehículo en una estación.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Devolución libre con `zonaId` (US-9), el marcado de excedidos por mantenimiento sin devolución (US-8, parte de R12), el importe y el recargo (US-12, US-13) y desbloquear (US-5, US-6).

## Dependencias

Usa el esquema y la forma de US-6: tablas `usuario`, `prestamo` y `reserva`, `sembrarE2` y `createApp({ db, ahora })`. Si US-6 aún no está fusionada al implementar, se crean aquí con la misma forma.

## Preguntas abiertas

- Se toma `usuarioId` del cuerpo, como en US-6 (la autenticación real está fuera de alcance, E0).
- La épica no define qué pasa al devolver un préstamo ya `FINALIZADO`. Decisión del equipo tras la revisión de US-7 (ADR-011): para su titular no hay préstamo en curso con ese id → 404 `NO_ENCONTRADO`, sin tocar el préstamo ni el vehículo (CA20). A otro usuario se le sigue respondiendo R7 (`NO_ES_TITULAR`), la primera regla de la tabla.
- R11 dice `⌊minutos / 3⌋` y `minutos` ya está redondeado hacia arriba (R10): se usa el valor redondeado (CA17).
- `excedido` compara la duración real con 4 h (más de 4 h exactas es exceso; 4 h justas no).
