## Why

Cambio de requisitos **CR1 · Zonas y devolución libre** (`docs/epicas/CR1.md`, publicado el día 2 a las 17:45). El informe de impacto (`docs/plan/impacto-CR1.md`) lista 11 historias por coincidencia de códigos de error; el análisis real deja solo dos con spec o código ya escritos que CR1 deja desfasados.

## What Changes

- **US-12 (cobro, E3 R1–R3)**: CR1 C5 añade un recargo de 1,00 € a la devolución libre. El recargo no se descuenta con el bono, no cuenta para el tope diario y se suma al total. Hoy `cobrarPrestamo` devuelve `recargoCent: 0` fijo y la spec de US-12 no menciona la devolución libre. Se reabre la historia con cuatro criterios nuevos (CA14–CA17).
- **US-7 (devolver, E2 R7–R12)**: CR1 C2 hace que devolver admita `{ zonaId }` en lugar de `{ estacionId }`. El criterio CA19 («sin indicar estación») pasa a «sin indicar ni estación ni zona». No añade comportamiento: la devolución con `zonaId` es de US-9. La corrección vive en la rama de US-7, cuya spec aún no está fusionada.

## Capabilities

### New Capabilities
(ninguna)

### Modified Capabilities
- `importe-viaje`: recargo de devolución libre (US-12). Como `openspec/specs/` aún está vacío (ningún change está archivado), el delta se escribe como `ADDED` y se funde con el change `us-12-cobrar-el-importe-al-devolver` al archivar.

## Fuera de alcance

Lo que CR1 ya cubre por otra vía y no reabre nada:
- **Historias nuevas** US-9, US-10 y US-11, que siguen el camino normal por `/spec`.
- **Comentarios de CR1 en los issues** de US-1, US-3, US-4, US-6 y US-7 (puerta 1 de CR1, `8005fc2`). US-1 y US-3 ya los recogen en su spec; US-6 y US-7 en la suya (CA11 y CA15); US-4 los recogerá con `/spec US-4`.
- **US-14, US-15, US-18, US-19, US-20, US-28**, que el informe lista solo por compartir un código de error.

## Preguntas abiertas

- El informe de impacto no distingue entre reglas que cambian y códigos que solo se citan. Conviene afinar `scripts/impacto.js` para próximos CR.
- La hora de descarga del CR no consta: se usa la de publicación de `docs/epicas/CR1.md` (17:45 del día 2).
