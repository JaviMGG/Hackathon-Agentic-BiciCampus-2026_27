## Why

Historia **[US-21] Resolver una incidencia y devolver el vehículo a servicio** (issue #70, épica E4): al marcar una incidencia como RESUELTA el vehículo vuelve a estar disponible en su estación cuando ya no hay averías graves.

## What Changes

- La transición `EN_REPARACION` → `RESUELTA` de `PATCH /api/incidencias/:id` (US-20) guarda `resueltaEn` y aplica E4 R11: un vehículo `AVERIADO` sin más `GRAVE` sin resolver pasa a `DISPONIBLE` en su estación; una incidencia `BATERIA` pone la batería del patinete al 100 %.
- Un vehículo con otra incidencia `GRAVE` sin resolver sigue `AVERIADO`; uno que no está `AVERIADO` no cambia.
- Reglas cubiertas: E4 R9 (con US-20) y R11.

## Capabilities

### New Capabilities
- `resolver-incidencia`: efectos de resolver una incidencia sobre el vehículo.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Permisos y transiciones inválidas (US-20), alta de incidencias y el efecto de la GRAVE al reportarla (US-17, US-18).

## Preguntas abiertas

- «Sin resolver» se entiende como `ABIERTA` o `EN_REPARACION`, igual que en R3 y en el KPI del panel (US-22).
- «En su estación» es la estación que conserva el vehículo (`estacion_id`): un AVERIADO ocupa dock (E1 R2). Si se devolvió AVERIADO en una estación (US-18 CA4), vuelve a DISPONIBLE ahí.
- Resolver una GRAVE sobre un vehículo ya `DISPONIBLE` o `EN_USO` no tiene criterio; el vehículo no cambia.
- Dependencias: tabla `incidencia` (US-17), `sembrarE4`, `sembrarE2` (de US-19) y `createApp({ db, ahora })`; operación de US-20.
