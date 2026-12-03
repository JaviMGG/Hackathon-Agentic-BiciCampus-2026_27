## Why

Historia **[US-20] Avanzar el estado de una incidencia** (issue #69, épica E4): el OPERARIO deja constancia del avance de cada reparación sin saltos ni vueltas atrás.

## What Changes

- Nuevo endpoint `PATCH /api/incidencias/:id` con `{ usuarioId, estado }`, solo para el OPERARIO (E4 R8).
- Ciclo de vida `ABIERTA` → `EN_REPARACION` → `RESUELTA`; el resto se rechaza con 409 `TRANSICION_INVALIDA` (E4 R9).
- Pasar a `EN_REPARACION` no cambia el vehículo. El efecto de pasar a `RESUELTA` (vehículo a DISPONIBLE, batería al 100 %, `resueltaEn`) es de US-21.
- Reglas cubiertas: E4 R8 y R9.

## Capabilities

### New Capabilities
- `estado-de-incidencia`: transiciones permitidas y permisos del cambio de estado.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Efectos de resolver (US-21), cola (US-19), alta de incidencias (US-17, US-18).

## Preguntas abiertas

- La épica no define el endpoint ni el HTTP de éxito: se usa `PATCH /api/incidencias/:id` y 200.
- Pasar a su estado actual (p. ej. `ABIERTA` a `ABIERTA`) no tiene criterio; se trata como `TRANSICION_INVALIDA`.
- Incidencia inexistente: 404 `NO_ENCONTRADO` (ADR-009); `estado` desconocido: 422 `PETICION_INVALIDA`. Sin criterio propio.
- Dependencias: tabla `incidencia` (US-17), `sembrarE4` (incidencia semilla de B-060, definida en US-19), `sembrarE2` y `createApp({ db, ahora })`.
