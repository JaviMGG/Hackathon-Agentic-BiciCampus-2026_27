# Impacto de CR1

Generado por `npm run impacto -- CR1` a partir de `docs/epicas/CR1.md` y `docs/indice-reglas.md`.

## Extraído del CR

- Reglas citadas: —
- Códigos de error: `ROL_NO_AUTORIZADO`, `DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA`, `FUERA_DE_ESTACION`, `VEHICULO_NO_DISPONIBLE`, `DEVOLUCION_LIBRE_BLOQUEADA`, `ESTACION_LLENA`, `NO_ES_TITULAR`, `ESTACION_NO_OPERATIVA`, `EN_USO`, `BONO_PLUS`
- Valores con unidad: `1,00 €`, `2,00 €`, `3,00 €`, `17 %`, `10 min`, `50 %`

## Afecta a algo existente

| Regla | Código | Historia | Spec | Test | Commit | Motivo |
|---|---|---|---|---|---|---|
| E2.R2 | VEHICULO_NO_DISPONIBLE | US-18, US-4, US-5, US-6 | — | — | — | código citado |
| E2.R7 | NO_ES_TITULAR | US-7 | — | — | — | código citado |
| E2.R8 | ESTACION_NO_OPERATIVA | US-11, US-7 | — | — | — | código citado |
| E2.R9 | ESTACION_LLENA | US-11, US-28, US-7 | — | — | — | código citado |
| E3.R8 | NO_ES_TITULAR | US-14, US-15 | — | — | — | código citado |
| E4.R8 | ROL_NO_AUTORIZADO | US-19, US-20 | — | — | — | código citado |

## Es nuevo (no está en el índice)

- Reglas: —
- Códigos de error: `DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA`, `FUERA_DE_ESTACION`, `DEVOLUCION_LIBRE_BLOQUEADA`, `EN_USO`, `BONO_PLUS`

## Dónde aparecen en specs y tests

- `ROL_NO_AUTORIZADO`: sin apariciones
- `DEVOLUCION_LIBRE_NO_PERMITIDA`: sin apariciones
- `ZONA_PROHIBIDA`: sin apariciones
- `FUERA_DE_ESTACION`: `apps/api/src/http/estaciones.test.ts`, `apps/api/src/http/vehiculos.test.ts`
- `VEHICULO_NO_DISPONIBLE`: sin apariciones
- `DEVOLUCION_LIBRE_BLOQUEADA`: sin apariciones
- `ESTACION_LLENA`: sin apariciones
- `NO_ES_TITULAR`: sin apariciones
- `ESTACION_NO_OPERATIVA`: sin apariciones
- `EN_USO`: `apps/api/src/http/estaciones.test.ts`
- `BONO_PLUS`: `apps/api/src/domain/bonos.test.ts`, `apps/api/src/domain/cobro.test.ts`
- `1,00 €`: `apps/api/src/domain/tarifas.test.ts` (revisar si es el valor que cambia)
- `10 min`: `apps/api/src/domain/cobro.test.ts`, `apps/api/src/domain/reserva.test.ts`, `apps/api/src/domain/tarifas.test.ts` (revisar si es el valor que cambia)
- `50 %`: `apps/api/src/domain/cobro.test.ts`, `apps/api/src/domain/tarifas.test.ts` (revisar si es el valor que cambia)

## Historias a reabrir

`US-18`, `US-4`, `US-5`, `US-6`, `US-7`, `US-11`, `US-28`, `US-14`, `US-15`, `US-19`, `US-20`
