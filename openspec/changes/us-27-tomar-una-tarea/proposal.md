## Why

Historia **[US-27] Tomar una tarea** (issue #79, épica CR2): el OPERARIO toma una tarea pendiente para responsabilizarse de ella, con un máximo de 3 asignadas a la vez.

## What Changes

- Nuevo endpoint `POST /api/tareas/:id/tomar` con `{ usuarioId }`: `PENDIENTE` → `ASIGNADA` con `asignadaA = usuarioId` (CR2.W7).
- Solo el rol `OPERARIO` (`ROL_NO_AUTORIZADO`, 409) y con menos de 3 tareas `ASIGNADA` (`CUPO_OPERARIO`, 409).
- Si fallan rol y cupo a la vez, se devuelve `ROL_NO_AUTORIZADO` (primera de la tabla de la épica).
- Reglas cubiertas: CR2.W7.

## Capabilities

### New Capabilities
- `tomar-tarea`: asignar una tarea pendiente a un operario con cupo.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Completar tareas (US-28, US-29), cola (US-26), generación (US-23 a US-25).

## Preguntas abiertas

- ADR-004 no lista `CUPO_OPERARIO`: se fija 409 (estado del usuario, como `LIMITE_INCIDENCIAS`) en la spec y el test; añadirlo a la tabla del ADR al cerrar.
- Tomar una tarea inexistente (404 `NO_ENCONTRADO`, ADR-009) o que no esté `PENDIENTE` no tiene criterio ni código en la épica; no se especifica.
- Identificación: `usuarioId` en el cuerpo (convención de US-10 y US-11); roles de los usuarios semilla de E0.
- Dependencia: tabla `tarea` de US-23.
