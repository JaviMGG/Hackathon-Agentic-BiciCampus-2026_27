## Why

Historia **[US-19] Consultar la cola de incidencias** (issue #68, épica E4): el OPERARIO ve las incidencias ordenadas por gravedad y antigüedad para atender primero lo más urgente.

## What Changes

- Nuevo endpoint `GET /api/incidencias?usuarioId=…&estado=…`, solo para el OPERARIO (409 `ROL_NO_AUTORIZADO` si no).
- Filtro opcional por `estado` y orden por gravedad (`GRAVE` primero) y antigüedad.
- Reglas cubiertas: E4 R8 y R10.

## Capabilities

### New Capabilities
- `cola-de-incidencias`: consulta ordenada y filtrada de las incidencias.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Alta de incidencias (US-17, US-18), cambio de estado (US-20, US-21) y el panel (US-22).

## Preguntas abiertas

- Sin `estado` se devuelven todas las incidencias; ningún criterio lo ejercita.
- `estado` inválido: 422 `PETICION_INVALIDA` (ADR-009), sin criterio propio.
- Forma de la respuesta: array de `{ id, vehiculoId, usuarioId, tipo, gravedad, descripcion, estado, creadaEn, resueltaEn }`, la misma que devuelve el alta de US-17.
- Dependencias: tabla `incidencia` (US-17), `sembrarE4` (incidencia semilla de B-060), `sembrarE2` (usuarios u1–u5) y `createApp({ db, ahora })`.
