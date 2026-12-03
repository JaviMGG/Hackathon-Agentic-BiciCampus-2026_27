## Why

Historia **[US-1] Consultar estaciones con su disponibilidad** (issue #9, épica E1, modificada por CR1): el USUARIO necesita ver qué hay y dónde. Es la primera historia del producto y fija el esquema y la semilla de la que dependen las demás.

## What Changes

- Nuevo endpoint `GET /api/estaciones`: estaciones activas con `bicisDisponibles`, `patinetesDisponibles`, `docksLibres` y `semaforo`, ordenadas por nombre.
- Reglas cubiertas: E1.R1, E1.R2, E1.R3, E1.R4, E1.R7 y el efecto de CR1.C4 (un vehículo `FUERA_DE_ESTACION` no ocupa dock ni cuenta como disponible).
- Primer esquema SQLite y semilla de E1 (8 estaciones activas, ST-09 inactiva, 60 bicis, 20 patinetes, B-060 `AVERIADO`).

## Capabilities

### New Capabilities
- `estaciones-disponibilidad`: listado de estaciones activas con su disponibilidad y semáforo.

### Modified Capabilities
(ninguna: `openspec/specs/` está vacío)

## Fuera de alcance

Ficha de estación (US-2), búsqueda de vehículos (US-3), regla E1.R5–R6, gestión de zonas (US-10) y cualquier transición de estado de vehículos (E2). Este change solo *lee* los estados.

## Preguntas abiertas

- CR1.C4 exige la zona `Z-01` y el estado `FUERA_DE_ESTACION` antes de que exista US-10: el esquema debe admitirlos aunque aquí solo se preparen en el test.
