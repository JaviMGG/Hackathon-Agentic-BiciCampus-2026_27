## Why

Historia **[US-3] Buscar vehículos con filtros combinables** (issue #11, épica E1, modificada por CR1): el USUARIO encuentra el vehículo que le sirve por tipo, estación, disponibilidad y batería. Cierra E1.

## What Changes

- Nuevo endpoint `GET /api/vehiculos` con los filtros `tipo`, `estacionId`, `soloDisponibles`, `bateriaMin` y `estado`, combinables con Y.
- Cada vehículo lleva `reservable`, la marca «batería baja» y su `zonaId` (E1.R6, CR1.C8).
- Reglas cubiertas: E1.R1, E1.R5, E1.R6, E1.R7, CR1.C8 y CR1.C4 (un vehículo `FUERA_DE_ESTACION` no cuenta como disponible).

## Capabilities

### New Capabilities
- `busqueda-vehiculos`: catálogo de vehículos con filtros combinables.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Listado y ficha de estaciones (US-1, US-2), creación de zonas (US-10), reservar o desbloquear (E2), paginación.

## Preguntas abiertas

- La épica no dice qué hacer con parámetros inválidos (`tipo` desconocido, `bateriaMin` fuera de 0–100): se valida con zod y responde 422 (CLAUDE.md). Resuelto por ADR-009: el cuerpo es `{ code: "PETICION_INVALIDA", message }`, fijado en la spec delta (CA12) y cubierto por su test.
- Los vehículos `EN_USO` no tienen estación: se muestran en el catálogo salvo que un filtro los excluya (E1.R1 solo oculta los de estaciones inactivas). Ningún criterio lo ejercita.
- Forma del vehículo: `{ id, tipo, estado, estacionId, zonaId, bateria, reservable, marca }`; se reutiliza la de la ficha de US-2.
