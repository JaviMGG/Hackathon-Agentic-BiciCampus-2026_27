# Impacto de CR1

Generado por `npm run impacto -- CR1` a partir de `docs/epicas/CR1.md` y `docs/indice-reglas.md`.

## Extraído del CR

- Reglas citadas: `E2.R8`, `E2.R9`, `E2.R10`, `E1.R2`, `E1.R3`, `E2.R2`, `E3.R3`, `E3.R4`, `E1.R5`, `E2.R5`
- Códigos de error: `ROL_NO_AUTORIZADO`, `DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA`, `FUERA_DE_ESTACION`, `VEHICULO_NO_DISPONIBLE`, `DEVOLUCION_LIBRE_BLOQUEADA`, `ESTACION_LLENA`, `NO_ES_TITULAR`, `ESTACION_NO_OPERATIVA`, `EN_USO`, `BONO_PLUS`
- Valores con unidad: `1,00 €`, `2,00 €`, `3,00 €`, `17 %`, `10 min`, `50 %`

## Afecta a algo existente

| Regla | Código | Historia | Spec | Test | Commit | Motivo |
|---|---|---|---|---|---|---|
| E1.R2 | — | US-1, US-2 | — | — | — | regla citada |
| E1.R3 | — | US-1, US-2 | — | — | — | regla citada |
| E1.R5 | — | US-3 | — | — | — | regla citada |
| E2.R2 | VEHICULO_NO_DISPONIBLE | US-4, US-5, US-6, US-8 | — | — | — | regla citada + código citado |
| E2.R5 | BATERIA_INSUFICIENTE | US-4, US-5, US-6, US-8 | — | — | — | regla citada |
| E2.R7 | NO_ES_TITULAR | US-7, US-8 | — | — | — | código citado |
| E2.R8 | ESTACION_NO_OPERATIVA | US-7, US-8 | — | — | — | regla citada + código citado |
| E2.R9 | ESTACION_LLENA | US-7, US-8 | — | — | — | regla citada + código citado |
| E2.R10 | — | US-7, US-8 | — | — | — | regla citada |
| E3.R3 | — | — | — | — | — | regla citada |
| E3.R4 | — | — | — | — | — | regla citada |
| E3.R8 | NO_ES_TITULAR | — | — | — | — | código citado |
| E4.R8 | ROL_NO_AUTORIZADO | — | — | — | — | código citado |

## Es nuevo (no está en el índice)

- Reglas: —
- Códigos de error: `DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA`, `FUERA_DE_ESTACION`, `DEVOLUCION_LIBRE_BLOQUEADA`, `EN_USO`, `BONO_PLUS`

## Dónde aparecen en specs y tests

- `ROL_NO_AUTORIZADO`: sin apariciones
- `DEVOLUCION_LIBRE_NO_PERMITIDA`: sin apariciones
- `ZONA_PROHIBIDA`: sin apariciones
- `FUERA_DE_ESTACION`: sin apariciones
- `VEHICULO_NO_DISPONIBLE`: sin apariciones
- `DEVOLUCION_LIBRE_BLOQUEADA`: sin apariciones
- `ESTACION_LLENA`: sin apariciones
- `NO_ES_TITULAR`: sin apariciones
- `ESTACION_NO_OPERATIVA`: sin apariciones
- `EN_USO`: sin apariciones
- `BONO_PLUS`: `apps/api/src/domain/bonos.test.ts`
- `1,00 €`: `apps/api/src/domain/tarifas.test.ts` (revisar si es el valor que cambia)
- `10 min`: `apps/api/src/domain/reserva.test.ts`, `apps/api/src/domain/tarifas.test.ts` (revisar si es el valor que cambia)
- `50 %`: `apps/api/src/domain/tarifas.test.ts` (revisar si es el valor que cambia)

## Historias a reabrir

`US-1`, `US-2`, `US-3`, `US-4`, `US-5`, `US-6`, `US-8`, `US-7`
