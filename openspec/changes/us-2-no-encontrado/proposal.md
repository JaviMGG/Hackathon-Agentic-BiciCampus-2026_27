## Why

Historia **[US-2] Ver la ficha de una estación** (issue #10, épica E1), ya fusionada. Su respuesta 404 a `GET /api/estaciones/:id` (estación inactiva o inexistente) devuelve solo `{ message }`, sin `code`. ADR-004 (docs/decisiones.md) exige que todo error lleve cuerpo `{ code, message }`, y ADR-009 fija los códigos: recurso inexistente → 404 `{ code: "NO_ENCONTRADO", message }`; petición mal formada → 422 `{ code: "PETICION_INVALIDA", message }`. Se reabre la spec de [US-2] para cumplirlos.

## What Changes

- [US-2] `GET /api/estaciones/:id` de una estación inexistente o inactiva (E1.R1) responde 404 con cuerpo `{ code: "NO_ENCONTRADO", message }` (ADR-004, ADR-009).
- El estado 404 no cambia; solo se añade el `code` al cuerpo.
- Nuevo test en rojo `[US-2] CA6` en `apps/api/src/http/estaciones-ficha.test.ts`. Los tests CA1–CA5 no cambian.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `ficha-estacion`: el 404 de la ficha lleva `code: "NO_ENCONTRADO"`. Como `openspec/specs/` aún no tiene la spec consolidada (el change `us-2-ver-ficha-estacion` no está archivado), el delta se escribe como `ADDED Requirements` sobre la misma capability.

## Fuera de alcance

- Cualquier otro endpoint (listado de estaciones de US-1, endpoints de E2 y E3, etc.).
- El caso 422 `PETICION_INVALIDA` de ADR-009: en esta ruta un `:id` con formato no válido se trata como estación inexistente (404), y eso no cambia aquí.
- El texto exacto de `message`.

## Preguntas abiertas

(ninguna)
