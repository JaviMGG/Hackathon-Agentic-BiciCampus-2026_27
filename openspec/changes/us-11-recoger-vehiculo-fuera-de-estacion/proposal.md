## Why

Historia **[US-11] Recoger un vehículo fuera de estación** (issue #27, cambio de requisitos CR1, regla C7): el OPERARIO recoge los patinetes dejados en una zona libre (US-9) y los lleva a una estación, para que vuelvan a estar disponibles.

## What Changes

- Nuevo endpoint `POST /api/vehiculos/:id/recoger` con `{ usuarioId, estacionId }`. Solo el `OPERARIO` puede; cualquier otro rol recibe 409 `ROL_NO_AUTORIZADO`.
- Aplica a la estación las reglas E2 R8 (existe y está activa, si no `ESTACION_NO_OPERATIVA`) y E2 R9 (con un dock libre, si no `ESTACION_LLENA`).
- Éxito: 200 con el vehículo `DISPONIBLE` en esa estación y sin zona; vuelve a ocupar un dock. La batería no cambia (CA2).
- Códigos genéricos de ADR-009: vehículo inexistente → 404 `NO_ENCONTRADO`; cuerpo inválido o usuario inexistente → 422 `PETICION_INVALIDA`.

## Capabilities

### New Capabilities
- `recogida-vehiculos`: el OPERARIO devuelve a una estación un vehículo fuera de estación.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Dejar el vehículo fuera de estación (US-9), reservar con la regla de batería (US-4, E2 R5; CA2 solo fija que recoger no cambia la batería), recargar baterías y recoger vehículos averiados (E4).

## Dependencias

Usa la tabla `usuario` y `sembrarE2` de US-6, que deben sembrar los cinco usuarios de E0 (u4 `OPERARIO`, u1 `USUARIO`, u5 `GESTOR`). Reutiliza el esquema de E1 (`vehiculo.estado = 'FUERA_DE_ESTACION'`, `zona_id`, `estacion_id`). Sin reloj.

## Preguntas abiertas

- La épica no define el contrato HTTP más allá de `POST /vehiculos/:id/recoger` y `{ estacionId }`: se toma `usuarioId` del cuerpo, como en US-6 y US-7 (la autenticación real está fuera de alcance, E0).
- La épica no dice qué pasa al recoger un vehículo que no está `FUERA_DE_ESTACION` (p. ej. uno `DISPONIBLE` o `EN_USO`). Decisión del equipo: 409 `VEHICULO_NO_DISPONIBLE`, el código que E2 R2 ya usa para un vehículo no disponible (CA11), así que no hace falta un código genérico nuevo.
- CA2 de la historia original («reservar P-017 devuelve BATERIA_INSUFICIENTE») depende de reservar, que es US-4: aquí solo se comprueba la batería.
