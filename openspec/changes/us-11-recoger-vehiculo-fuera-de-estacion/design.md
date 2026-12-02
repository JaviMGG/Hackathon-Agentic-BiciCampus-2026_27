## Contexto

Historia pequeña de CR1 con permisos por rol que reutiliza las reglas de estación de E2 R8–R9 (como US-7 al devolver). Sin reloj. Capas http → application → domain → infra (ADR-007).

## Decisiones

- **Endpoint**: `POST /api/vehiculos/:id/recoger` con `{ usuarioId, estacionId }` validado con zod. Éxito: 200 `{ id, estado, estacionId, zonaId }` del vehículo.
- **Orden de comprobación**: cuerpo (422 `PETICION_INVALIDA`, incluye usuario inexistente) → rol (409 `ROL_NO_AUTORIZADO`) → vehículo inexistente (404 `NO_ENCONTRADO`) → E2 R8 → E2 R9. Por eso un USUARIO que recoge un vehículo inexistente recibe 409, no 404.
- **`domain/recogida.ts`**: funciones puras. `puedeRecoger(rol)` es `true` solo para `OPERARIO`. La validación de estación (R8 inexistente o inactiva, R9 sin dock libre) se comparte con la devolución de US-7: una función `validarEstacionDestino({ estacion, ocupados })` que devuelve `ESTACION_NO_OPERATIVA`, `ESTACION_LLENA` o `null`.
- **Docks ocupados**: vehículos con `estacion_id` igual a la estación. El vehículo recogido está `FUERA_DE_ESTACION` sin estación, así que no cuenta antes y sí después.
- **`application/recogida.ts`**: lee usuario, vehículo y estación; en una transacción pasa el vehículo a `DISPONIBLE`, fija su `estacion_id` y deja `zona_id` a `NULL`. La batería no se toca.
- **Sin comprobar el estado del vehículo**: no hay criterio para un vehículo que no esté `FUERA_DE_ESTACION` (ver propuesta).

## Riesgos

- Si US-7 aún no está fusionada, `validarEstacionDestino` se crea aquí con la misma forma que usará la devolución.
- Un vehículo no `FUERA_DE_ESTACION` se podría «recoger» hasta que se decida el error: queda como pregunta abierta.
