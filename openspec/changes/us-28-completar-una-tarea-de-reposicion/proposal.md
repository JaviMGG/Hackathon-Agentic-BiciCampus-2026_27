## Why

Historia **[US-28] Completar una tarea de reposición o retirada** (issue #80, épica CR2): el OPERARIO indica los vehículos movidos para equilibrar las estaciones.

## What Changes

- Nuevo endpoint `POST /api/tareas/:id/completar` para tareas `REPONER` (`{ origenId, vehiculoIds[] }`) y `RETIRAR` (`{ destinoId, vehiculoIds[] }`): mueve los vehículos `DISPONIBLE`, pasa la tarea a `HECHA` y guarda `hechaEn` (CR2.W8).
- Valida al menos 1 vehículo, que estén en el origen y que el destino tenga docks libres (CR2.W9, E2 R9).
- Errores: `VEHICULOS_INSUFICIENTES` (422), `VEHICULO_NO_DISPONIBLE` (409), `ESTACION_LLENA` (409); si fallan varios, el primero de la tabla.
- Reglas cubiertas: CR2.W8 (REPONER, RETIRAR) y CR2.W9.

## Capabilities

### New Capabilities
- `completar-reposicion-retirada`: cerrar tareas REPONER y RETIRAR moviendo vehículos.

### Modified Capabilities
(ninguna)

## Fuera de alcance

RECOGER y RECARGAR (US-29), tomar tareas (US-27), generación (US-23 a US-25).

## Preguntas abiertas

- ADR-004 no lista `VEHICULOS_INSUFICIENTES`: se fija 422 (petición inválida) en la spec y el test; añadirlo a la tabla del ADR al cerrar.
- No hay criterio para completar una tarea no `ASIGNADA`, ajena a `usuarioId` o inexistente; no se especifica (ADR-009 daría 404 `NO_ENCONTRADO`).
- Identificación: `usuarioId` en el cuerpo (convención de US-10 y US-11).
- Dependencias: tabla `tarea` (US-23) y reloj `createApp({ db, ahora })`.
