## Why

Historia **[US-6] Desbloquear un vehículo disponible sin reserva** (issue #20, épica E2, modificada por CR1): el USUARIO empieza a usar un vehículo al momento, sin reservarlo antes. Es el primer camino que crea un `Prestamo`.

## What Changes

- Nuevo endpoint `POST /api/vehiculos/:id/desbloquear` con `{ usuarioId }`. Si pasa las reglas crea el préstamo `EN_CURSO` con un código `BC-XXXX`, pone el vehículo `EN_USO` y guarda la estación de origen.
- Reglas validadas en el orden de la tabla de E2: R1 (07:00–22:00), R2 (vehículo `DISPONIBLE`), R3 (usuario bloqueado, E3 R5), R4 (una reserva o préstamo a la vez), R5 (patinete con batería ≥ 20 %).
- CR1 C4: un vehículo `FUERA_DE_ESTACION` no es `DISPONIBLE`, así que se rechaza con `VEHICULO_NO_DISPONIBLE`.
- Códigos genéricos de ADR-009: vehículo inexistente → 404 `NO_ENCONTRADO`; petición sin usuario válido → 422 `PETICION_INVALIDA`.
- Esquema nuevo: tablas `usuario`, `prestamo` y `reserva` (diccionario de datos de E2) y semilla de usuarios u1–u3.

## Capabilities

### New Capabilities
- `desbloqueo-vehiculos`: iniciar un préstamo desbloqueando un vehículo disponible.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Desbloquear una reserva propia (US-5, `RESERVA_CADUCADA`), reservar (US-4), devolver (US-7), caducar reservas (US-8) y el cálculo de importes (E3). Esta historia solo **lee** los excesos de u3 para R3; no los genera.

## Preguntas abiertas

- La épica no dice cómo llega el usuario a la API (la autenticación real está fuera de alcance, E0): se toma `usuarioId` del cuerpo, validado con zod. Un usuario inexistente se trata como petición inválida (422).
- E2 R1 dice «de 07:00 a 22:00» sin precisar si las 22:00 en punto entran. Se asume que sí (cierre inclusivo) y ningún criterio lo ejercita; a las 22:01 ya se rechaza.
- El instante de un exceso para E3 R5 es el `fin` del préstamo excedido (el de la fila `prestamo` con `excedido = 1`).
