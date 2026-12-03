## Contexto

Historia pequeña de CR1 con permisos por rol que reutiliza las reglas de estación de E2 R8–R9 (como US-7 al devolver). Sin reloj. Capas http → application → domain → infra (ADR-007).

## Decisiones

- **Endpoint**: `POST /api/vehiculos/:id/recoger` con `{ usuarioId, estacionId }` validado con zod. Éxito: 200 `{ id, estado, estacionId, zonaId }` del vehículo.
- **Orden de comprobación**: cuerpo (422 `PETICION_INVALIDA`, incluye usuario inexistente) → rol (409 `ROL_NO_AUTORIZADO`) → vehículo inexistente (404 `NO_ENCONTRADO`) → vehículo no `FUERA_DE_ESTACION` (409 `VEHICULO_NO_DISPONIBLE`) → E2 R8 → E2 R9. Por eso un USUARIO que recoge un vehículo inexistente recibe 409, no 404.
- **`domain/recogida.ts`**: funciones puras. `puedeRecoger(rol)` es `true` solo para `OPERARIO`. La validación de estación (R8 inexistente o inactiva, R9 sin dock libre) se comparte con la devolución de US-7: una función `validarEstacionDestino({ estacion, ocupados })` que devuelve `ESTACION_NO_OPERATIVA`, `ESTACION_LLENA` o `null`.
- **Docks ocupados**: vehículos con `estacion_id` igual a la estación. El vehículo recogido está `FUERA_DE_ESTACION` sin estación, así que no cuenta antes y sí después.
- **`application/recogida.ts`**: lee usuario, vehículo y estación; en una transacción pasa el vehículo a `DISPONIBLE`, fija su `estacion_id` y deja `zona_id` a `NULL`. La batería no se toca.
- **Solo `FUERA_DE_ESTACION`**: recoger un vehículo en otro estado (`DISPONIBLE`, `EN_USO`, `AVERIADO`…) se rechaza con 409 `VEHICULO_NO_DISPONIBLE`, el código de E2 R2, sin cambiarlo (CA11). Lo decidió el equipo tras la revisión: sin esta guarda, recoger podía dejar DISPONIBLE un vehículo con un préstamo abierto o averiado.

## Riesgos

- Si US-7 aún no está fusionada, `validarEstacionDestino` se crea aquí con la misma forma que usará la devolución.
