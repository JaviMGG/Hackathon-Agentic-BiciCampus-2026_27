# Revisión US-3 — Buscar vehículos con filtros combinables

VEREDICTO: APROBADO
Historia: US-3 · verificar: PASA · spec: d686de4

## Hallazgos

Ninguno.

## Historial

- 1.ª vuelta: RECHAZADO por `testsIntactos`. Era un falso positivo: el diff desde `specSha`
  incluía tests de US-2 y US-12 (`851cf93`, `d12a7a0`, `d0b8f3a`) que entraron por fusiones de `main`.
  Se corrigió `verificar.js` para ignorar merges y lo ya presente en `origin/main`.
- 2.ª vuelta: APROBADO, con lectura línea a línea de `domain/`, `application/` y `http/` de vehículos.

## Revisado
- Spec (`openspec/changes/us-3-buscar-vehiculos/specs/busqueda-vehiculos/spec.md`):
  CA1–CA12 con test en verde, sin tests huérfanos ni códigos desconocidos.
- Lógica: filtros combinados con Y (R5); `bateriaMin` solo patinetes con batería no nula
  y >= mínimo (CA1–CA4); `soloDisponibles` exige DISPONIBLE (CA11); `estado` (CA10);
  estaciones inactivas ocultas (CA8); orden por id (CA9); `reservable` y batería baja vía
  `vehiculoFicha` (CA7).
- Casos límite: `bateriaMin=20` incluye P-017, 21 lo excluye; bicis con `bateriaMin` dan lista
  vacía; entero 0–100; parámetro repetido da 422.
- Pureza de `domain/`: sin reloj, azar, BD ni red (solo comentarios).
- 409/422: 422 `{ code: 'PETICION_INVALIDA', message }` (`http/vehiculos.ts:22`, ADR-009). Sin 409.
- ADR: coherente con ADR-004, ADR-005, ADR-007 y ADR-009.

## No verificado
- El revisor no volvió a ejecutar tests ni `npm audit`; se apoya en el JSON
  (59/59 api, 1/1 web, 0 vulnerabilidades).
