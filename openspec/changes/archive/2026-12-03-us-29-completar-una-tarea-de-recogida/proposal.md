## Why

Historia **[US-29] Completar una tarea de recogida o recarga** (issue #81, épica CR2): el OPERARIO devuelve a servicio los vehículos tirados y los patinetes sin batería.

## What Changes

- `POST /api/tareas/:id/completar` también atiende `RECOGER` (`{ estacionId }`, aplica CR1 C7 y E2 R8–R9) y `RECARGAR` (sin datos, batería al 100 %), y pasa la tarea a `HECHA` (CR2.W8).
- `ESTACION_LLENA` (409) si la estación elegida no tiene docks libres; la tarea sigue `ASIGNADA`.
- Reglas cubiertas: CR2.W8 (RECOGER, RECARGAR).

## Capabilities

### New Capabilities
- `completar-recogida-recarga`: cerrar tareas RECOGER y RECARGAR.

### Modified Capabilities
(ninguna)

## Fuera de alcance

REPONER y RETIRAR (US-28), tomar tareas (US-27), generación (US-23 a US-25), el endpoint `POST /vehiculos/:id/recoger` de US-11 (la lógica de recoger se reutiliza, no se duplica).

## Preguntas abiertas

- Completar una tarea no `ASIGNADA`, ajena al operario o inexistente no tiene criterio ni código en la épica; no se especifica.
- Estación inexistente o inactiva en `RECOGER`: se aplica lo que fije US-11 (404 `NO_ENCONTRADO`, ADR-009); no hay criterio aquí.
- Identificación: `usuarioId` en el cuerpo (convención de US-10 y US-11).
- Dependencias: tabla `tarea` (US-23) y la regla de recoger de US-11.
