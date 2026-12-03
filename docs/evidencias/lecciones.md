# Lecciones

Todo lo de abajo sale de PRs, commits y ficheros del repo a 2026-12-02. Las lecciones de agentes concretos (analista, idempotencia de `publicar`) están en `.claude/memory/lecciones.md` (LEC-001 a LEC-004).

## 1. Se quitó la puerta 1 (ADR-010)

- **Qué pasó:** en la revisión con stakeholders del 02-dic a las 18:45 nos dijeron que aprobar las historias antes de publicarlas es innecesario si se refinan dentro de la spec con un bucle.
- **Por qué cuadraba:** la puerta 1 era el principal atasco: E3, E4 y CR2 esperaban a que una persona cambiara una línea, mientras las puertas 2 y 3 ya revisan lo importante (ADR-010).
- **Qué cambió:** `publicar.mjs` ya no exige `ESTADO: APROBADO`; `/spec` refina los criterios del issue en un máximo de 2 vueltas; la puerta 2 revisa spec y criterios refinados. PRs #50 (ADR) y #51 (`/ciclo` y `/spec`).
- **Qué cambiaríamos:** preguntar a los stakeholders por las puertas antes de construir tres épicas alrededor de la primera.

## 2. Fusionar la spec de US-2 (#52) puso `main` en rojo

- **Qué pasó:** #52 («[US-2] 404 con code NO_ENCONTRADO · PUERTA 2 (spec)») traía un test CA6 en rojo a propósito, y su único check, `test`, estaba en FAILURE. Se fusionó a las 18:23. Después:
  - #53 parcheó la ruta para dejar `main` en verde (18:26).
  - #54 revirtió #53 porque la corrección debía ir por el change de OpenSpec (ADR-009) (18:28).
  - Las ejecuciones de CI de `main` de esos merges: #54 `failure`, #53 `cancelled`, #52 `cancelled`.
  - `main` volvió a verde con #55 (implementación, 18:45; CI `success`).
- **Lección:** la puerta 2 se **aprueba**, no se fusiona. Una rama de spec lleva tests en rojo por diseño y solo debe llegar a `main` junto con su implementación (PR de puerta 3). Por eso `/aprobar` mira el Approve de la PR y no toca `main`.
- **Qué hicimos:** la skill `/aprobar` (PR #46) comprueba la review `APPROVED` de otra persona y que no hayan cambiado ni el change ni los `*.test.ts` desde entonces.

## 3. Autofusiones

PRs en los que autor y quien fusiona coinciden, sin ninguna review en GitHub (`gh pr view`: reviews = 0):

| PR | Título |
|---|---|
| #30 | [US-1] Consultar estaciones con su disponibilidad |
| #32 | estado([US-1]): fusionada |
| #34 | [US-2] Ver la ficha de una estación |
| #36 | Quita @fission-ai/openspec de devDependencies |
| #55 | [US-2] 404 con code NO_ENCONTRADO (deja main en verde) |

- **Por qué importa:** la puerta 3 es que otra persona acepte y fusione. #30, #34 y #55 son historias; ninguna tuvo un segundo par de ojos en GitHub. De #55 consta en su cuerpo que la spec (#52) la aprobó JaviMGG, pero la implementación se fusionó sin review.
- **Contexto:** hay más PRs con autor = fusionador en el historial (#1–#8, #16, #31, #33, #37, #45, #46, #48, #53, #54). La mayoría son anteriores a las skills de puertas o son documentación/estado.
- **Qué cambiaríamos:** exigir en GitHub una aprobación antes de fusionar (protección de rama) en lugar de depender de la convención. El flujo ya lo pide: #38 (US-3) se fusionó por otra persona (hectorsaez).

## 4. US-1 estaba repartida en dos ficheros y rompía `verificar`

- **Qué pasó:** `[US-1]` aparece en `docs/historias/E1.md` y en `docs/historias/CR1.md` (CR1 añade criterios a una historia existente con `Modifica: US-1`). `verificar.js` abortaba con «aparece en varios sitios» en cuanto un CR modificaba una historia.
- **Arreglo:** commit `7f62358`: suma los CA de una historia repartida en varios ficheros y falla solo si un mismo `CAn` está repetido. Relacionado: LEC-004 documenta que el analista reiniciaba los `CAk` en las historias modificadas y se corrigió `analista.md`.
- **Otro caso de `verificar`:** `testsIntactos` daba un falso positivo en US-3 por tests heredados de `main` vía merges; se corrigió en `09c41bf` (ignora merges y lo que ya está en `origin/main`).
- **Y otro más, con historias apiladas:** US-7, US-8, US-24 y US-25 dependen de historias aún sin fusionar (US-6, US-23) y traen su rama con un merge. `testsIntactos` contaba los tests de esas ramas como modificados y bloqueaba cuatro historias mientras esperaban fusiones en serie. Un primer arreglo por commits (#102, primera versión) tenía dos agujeros que encontró la revisión humana: una edición hecha dentro de un merge no se veía (`--no-merges`), y quitar la etiqueta `[US-n]` desde otra rama colaba el cambio. Ahora se comparan árboles (spec contra HEAD): un test cambiado solo se perdona si no lleva la etiqueta de la historia ni en la spec ni en HEAD y llega idéntico de `origin/main` o de la rama de otra historia; borrados y renombrados cuentan siempre. Los dos agujeros tienen su test en `scripts/verificar.test.mjs`.

## 5. Un «Closes» en un comentario no cierra la issue

- **Qué pasó:** en #38 (US-3), `Closes #11` estaba en un comentario de la PR (18:55) y no en su cuerpo. El cuerpo de #38 no contiene `closes`. GitHub reporta la issue #11 cerrada a las 19:51 y sin ninguna PR en `closedByPullRequestsReferences`, es decir, no la cerró la PR; la PR se fusionó a las 18:56.
- **Lección:** la palabra clave solo cierra si va en el cuerpo de la PR (o en un commit que llegue a la rama por defecto). Pon `Closes #n` en el cuerpo al abrir la PR.
- **Nota:** las issues #9 y #10 también constan cerradas como COMPLETED sin PR asociada en `closedByPullRequestsReferences`. No hemos comprobado cómo se cerraron.

## 6. `/spec` no subía la rama ni abría el PR

- **Qué pasó:** `/spec` termina con commits locales (`spec(US-n)` y `estado(US-n): spec`) y deja la PR de puerta 2 como paso manual. `/aprobar` exige una PR abierta de esa rama y se detiene si no existe («Si no existe la PR de la rama, PARA y pide abrirla»).
- **Consecuencia:** US-5 a US-11 se abrieron en PRs (#58 a #64) como paso aparte de `/spec`.
- **Qué cambiaríamos:** que `/spec` haga push y abra la PR en borrador (el comentario de `/aprobar` ya da por hecho que existe una PR en borrador). Está sin hacer.
