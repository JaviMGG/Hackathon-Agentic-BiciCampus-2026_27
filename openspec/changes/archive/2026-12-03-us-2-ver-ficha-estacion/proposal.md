## Why

Historia **[US-2] Ver la ficha de una estación** (issue #10, épica E1): el USUARIO abre una estación y ve qué bicis y patinetes puede coger allí. Reutiliza el esquema y la semilla de US-1.

## What Changes

- Nuevo endpoint `GET /api/estaciones/:id`: la disponibilidad de la estación (mismos campos que el listado) más la lista de sus vehículos presentes, ordenados por id.
- Cada vehículo lleva `reservable` y, si su batería es < 20 %, la marca `"batería baja"` (E1.R6).
- Una estación inactiva o inexistente responde 404.
- Reglas cubiertas: E1.R1, E1.R2, E1.R3, E1.R6, E1.R7.

## Capabilities

### New Capabilities
- `ficha-estacion`: ficha de una estación activa con su disponibilidad y sus vehículos.

### Modified Capabilities
(ninguna: `openspec/specs/` aún no tiene specs archivadas)

## Fuera de alcance

Listado de estaciones (US-1), búsqueda y filtros de vehículos (US-3, E1.R5), reservar o desbloquear (E2).

## Preguntas abiertas

- La épica no fija el cuerpo del 404 ni el nombre de los campos de la ficha. Se asume `{ code: "ESTACION_NO_ENCONTRADA", message }` solo si ADR-004 lo asigna; mientras tanto el test solo exige el estado 404.
- La marca "batería baja" se modela como campo `marca` del vehículo (`"batería baja"` o `null`). Si el equipo prefiere otro nombre, hay que cambiarlo aquí antes de aprobar.
