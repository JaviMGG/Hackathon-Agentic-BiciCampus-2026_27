# Cambios de requisitos

Evidencia del criterio D (adaptabilidad). Estado de `main` a 2026-12-03: CR1 y CR2 absorbidos y fusionados.

Fuentes: `docs/epicas/CR1.md`, `docs/epicas/CR2.md`, `docs/historias/CR1.md`, `docs/historias/CR2.md`, `docs/plan/cambios-log.md`, `docs/plan/impacto-CR1.md`, `docs/plan/impacto-CR2.md`, `.claude/memory/lecciones.md` (LEC-004), el `git log` y las PRs indicadas. Resumen generado en `generados/cambios-requisitos.md`.

## Cómo entra un CR

Nunca se parchea código. `scripts/epica.mjs CRn` lo descarga → `scripts/impacto.js` lista qué reglas, specs y tests toca (0 tokens) → el `analista` escribe historias nuevas y criterios nuevos para las existentes con `Modifica: US-n` → `/cambio` crea el change de OpenSpec sobre la spec existente, reabre historias y deja los tests en rojo → se sigue el flujo normal desde `/spec`.

## CR1 · Zonas y devolución libre

| Dato | Valor |
|---|---|
| Descargado | día 2, 17:25 (`8005fc2`; la épica anuncia la publicación a las 17:45) |
| Historias publicadas | 17:34 (`8005fc2`): US-9 a US-11 y comentario en las 5 historias existentes que modifica |
| Entró con `/cambio` | 21:36 (`9f57eb9`). `cambios-log.md` decía 20:36: era la hora UTC (ver «Qué aprendimos») |
| Informe de impacto | `docs/plan/impacto-CR1.md` |
| Change de OpenSpec | `cr-1-zonas-devolucion-libre` sobre la spec de US-12 (`spec(US-12)` en `9f57eb9`, 21:36; PR #65, archivado) |
| Historias nuevas | US-9 devolver en zona libre (#64), US-10 crear zonas (#62), US-11 recoger fuera de estación (#63) |
| Historias existentes modificadas | 6, con 10 criterios nuevos: US-1 CA9, US-3 CA10–CA11, US-4 CA13, US-6 CA11, US-7 CA15 y US-12 CA14–CA17 |
| Estado | todo fusionado; los 10 criterios nuevos tienen su test `[US-n] CAk` |

- **Por dónde entró cada criterio:** los de US-1, US-3, US-4, US-6 y US-7 entraron en la spec de cada historia al hacer `/spec`, porque ninguna tenía aún la spec aprobada (US-1 en `c1fd73c`, 17:47, y US-3 en `91784ef`, 18:25, antes de fusionarlas). US-12 sí tenía la spec aprobada (PR #48), así que `/cambio` creó un change sobre ella y dejó CA14–CA17 en rojo; en la misma pasada precisó CA19 de US-7 (`c4d44ec`).
- **Qué se rehízo:** nada se reescribió. Un patinete `FUERA_DE_ESTACION` deja de contar como disponible (US-1, US-3) y no se puede reservar ni desbloquear (US-4, US-6). Devolver admite `{ zonaId }` además de `{ estacionId }` (US-7). La devolución libre lleva un recargo de 1,00 € que no descuenta el bono ni cuenta para el tope diario (US-12 CA14–CA17, en `apps/api/src/domain/cobro.test.ts`).
- **El informe de impacto acertó a medias.** Busca por código de error citado: listó 11 historias (US-4, US-5, US-6, US-7, US-11, US-14, US-15, US-18, US-19, US-20, US-28). De las 6 que CR1 modifica de verdad solo encontró 3 (US-4, US-6, US-7), y no encontró US-1, US-3 ni US-12 porque esos cambios no tienen código de error (disponibilidad y recargo). Además, tomó por códigos de error `EN_USO` y `BONO_PLUS`, que son un estado y un tipo de bono. El alcance real lo fijaron el `analista` y una persona.
- **Agentes que cambiaron por CR1:** el `analista` pasó de Haiku a Sonnet (PR #33). La comparación sobre CR1 (LEC-004) lo justificó: 41 criterios frente a 23, con los valores de E3 y el orden de validación. También se corrigió su formato de `Modifica: US-n` (`a7b4296`) y `publicar.mjs` acepta las dos posiciones.
- **Pendiente:** el HTTP de `DEVOLUCION_LIBRE_NO_PERMITIDA` (422), `ZONA_PROHIBIDA` (409) y `DEVOLUCION_LIBRE_BLOQUEADA` (409) es una propuesta de la spec de US-9, coherente en `docs/decisiones.md`, `apps/api/src/http/errores.ts` y la spec. ADR-004 lo marca como pendiente de confirmar con un coach.

## CR2 · Rebalanceo y tareas del operario

| Dato | Valor |
|---|---|
| Publicado | día 2, 18:15 (según la épica) |
| Descargado | 18:31 (`c0d7e0b`) |
| Borrador del analista | 18:37 (`c0d7e0b`, PR #49): 8 historias, 49 criterios |
| Publicado como issues | 21:56 (`eb16009`, PR #82), con `docs/plan/impacto-CR2.md`. Esperó a que E4 estuviera publicada, porque modifica US-22 (E4) y su issue aún no existía |
| Historias nuevas | US-23 a US-29 (PRs #83 a #89) |
| Historia existente modificada | US-22 panel de flota: CA9–CA11 (tareas abiertas y tiempo medio de resolución), en su spec `spec(US-22)` (`3666ee0`, 22:39) y PR #90 |
| Change de OpenSpec propio | no hay: no pasó por `/cambio` |
| Estado | todo fusionado |

- **Por qué no hubo `/cambio`:** CR2 solo modificaba una historia, US-22, y su spec aún no estaba aprobada: `/spec` la creó a las 22:15 (`30995bd`) y sus tres criterios nuevos se añadieron a esa misma spec a las 22:39 (`3666ee0`), antes de la puerta 2, en lugar de en un change aparte. El resto de CR2 son historias nuevas que siguieron el flujo normal. La fila de `cambios-log.md` se añadió después, a partir del `git log`, porque la escribe `/cambio`.
- **El informe de impacto** listó 9 historias por código citado (US-4, US-5, US-6, US-7, US-11, US-18, US-19, US-20 y US-28, todas por `VEHICULO_NO_DISPONIBLE`, `ESTACION_LLENA` o `ROL_NO_AUTORIZADO`) y no listó US-22, la única que CR2 modifica, porque su cambio (W11) no cita ningún código. Es el mismo límite que con CR1.
- **Lo que CR2 cambió del sistema:**
  - El `analista` repitió con CR2 los dos defectos de formato de CR1 (`Modifica:` mal colocado y CA reiniciados en CA1). Eso confirmó que la causa estaba en `analista.md` y no en el modelo. Se corrigió el agente y `publicar.mjs` comprueba antes de crear nada que existen los issues de las historias modificadas (LEC-004).
  - `verificar.js` no reconocía celdas con varios códigos (`A` / `B`) en las tablas de CR2: PR #100.
  - Historias apiladas (US-24 y US-25 dependían de US-23) hacían saltar `testsIntactos`: PR #102, con dos agujeros que encontró la revisión humana y que ahora tienen test.
- **Seguridad:** la auditoría de E4 incluye CR2 (`docs/qa/seguridad-E4.md`, APROBADO). Sus hallazgos (`GET /tareas` abierto a cualquier rol, tope de vehículos por tarea) se corrigieron en la PR #112 con el ADR-015.
- **Pendiente:** el HTTP de `CUPO_OPERARIO` (409) y `VEHICULOS_INSUFICIENTES` (422), igual que los de CR1.

## Coste

No se midió el coste de cada CR por separado: `budget.js` mide por sesión, no por pieza (LEC-001). Lo único medido es el `analista`:

| CR | Modelo | Tokens | Tiempo | Criterios |
|---|---|---|---|---|
| CR1 | Haiku (trabajo real) | 63.444 | 134 s | 23 |
| CR1 | Sonnet (comparación) | 46.486 | 125 s | 41 |
| CR2 | Sonnet | 39.303 | 110 s | 49 |

Los pasos deterministas (`epica.mjs`, `impacto.js`, `publicar.mjs`, `verificar.js`) cuestan 0 $. El coste por persona está en `coste.md`.

## Qué aprendimos

- **La hora del registro salía en UTC.** `/cambio` pedía la hora con `TZ=Europe/Madrid date`, que en Windows no respeta la zona y devuelve UTC: la entrada de CR1 quedó como 20:36 cuando el commit es de las 21:36 +0100. Se corrigió el registro y la skill usa ahora `node` con `timeZone: 'Europe/Madrid'`, igual que la regla de dominio de la hora.

- **`impacto.js` encuentra lo que tiene código de error, y nada más.** En los dos CR se le escaparon los cambios de comportamiento sin código (disponibilidad, recargo, métricas del panel) y listó historias que solo comparten un código. Sirve como punto de partida, pero el alcance lo cierran el `analista`, que lee el CR entero, y una persona.
- **`/cambio` solo hace falta cuando la historia ya tiene la spec aprobada.** Si aún no la tiene, sus criterios nuevos entran directamente en su spec al hacer `/spec` (US-1, US-3, US-4, US-6 y US-7 en CR1; US-22 en CR2). Si ya la tiene, `/cambio` crea un change sobre ella y la reabre con tests en rojo (US-12 en CR1).
