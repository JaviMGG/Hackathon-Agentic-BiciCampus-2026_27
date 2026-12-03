# Impacto de CR2

Generado por `npm run impacto -- CR2` a partir de `docs/epicas/CR2.md` y `docs/indice-reglas.md`.

## Extraído del CR

- Reglas citadas: —
- Códigos de error: `FUERA_DE_ESTACION`, `ROL_NO_AUTORIZADO`, `CUPO_OPERARIO`, `VEHICULOS_INSUFICIENTES`, `VEHICULO_NO_DISPONIBLE`, `ESTACION_LLENA`
- Valores con unidad: `25 %`, `50 %`, `10 %`, `20 %`, `100 %`, `19 %`

## Afecta a algo existente

| Regla | Código | Historia | Spec | Test | Commit | Motivo |
|---|---|---|---|---|---|---|
| E2.R2 | VEHICULO_NO_DISPONIBLE | US-18, US-4, US-5, US-6 | — | — | — | código citado |
| E2.R9 | ESTACION_LLENA | US-11, US-28, US-7 | — | — | — | código citado |
| E4.R8 | ROL_NO_AUTORIZADO | US-19, US-20 | — | — | — | código citado |

## Es nuevo (no está en el índice)

- Reglas: —
- Códigos de error: `FUERA_DE_ESTACION`, `CUPO_OPERARIO`, `VEHICULOS_INSUFICIENTES`

## Dónde aparecen en specs y tests

- `FUERA_DE_ESTACION`: `apps/api/src/http/estaciones.test.ts`, `apps/api/src/http/vehiculos.test.ts`
- `ROL_NO_AUTORIZADO`: sin apariciones
- `CUPO_OPERARIO`: sin apariciones
- `VEHICULOS_INSUFICIENTES`: sin apariciones
- `VEHICULO_NO_DISPONIBLE`: sin apariciones
- `ESTACION_LLENA`: sin apariciones
- `50 %`: `apps/api/src/domain/cobro.test.ts`, `apps/api/src/domain/tarifas.test.ts` (revisar si es el valor que cambia)
- `20 %`: `apps/api/src/http/estaciones-ficha.test.ts`, `apps/api/src/http/vehiculos.test.ts` (revisar si es el valor que cambia)

## Historias a reabrir

`US-18`, `US-4`, `US-5`, `US-6`, `US-11`, `US-28`, `US-7`, `US-19`, `US-20`
