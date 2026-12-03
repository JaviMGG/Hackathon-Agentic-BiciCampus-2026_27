# Sistema de agentes (BiciCampus)

> Diseño del equipo. Algunas piezas (scripts, skills, agentes, `.claude/memory/INDEX.md`) todavía no existen; se crean según avanza el proyecto.

Principio: cada tarea va a la pieza más barata que la haga bien.
Script (0 $) > skill (sesión actual) > subagente (solo por aislamiento o independencia).
Las piezas se pasan rutas de fichero, nunca contenido. Antes de decidir algo, lee
`.claude/memory/INDEX.md` y abre solo la entrada que necesites.

## Flujo (lo lanza `/ciclo <épica|CR>` y retoma desde `docs/plan/estado.md`)

Dos puertas humanas: la spec (PUERTA 2) y el merge (PUERTA 3). Conservan su número.

1. `scripts/epica.mjs Ex` → `docs/epicas/Ex.md`
2. Agente analista (sonnet) + skill `gherkin` → `docs/historias/Ex.md`
   PUERTA 1 eliminada por feedback del stakeholder (ADR-010, 02-dic 18:45); el refinado de criterios pasa a /spec.
3. `npm run publicar -- Ex` (sin parar) → issues `[US-n]` con labels + `estado.md`.
   `/clear`. Cada historia en su rama `us-n-slug`.
4. Skill `/spec US-n` (sonnet) → refina los criterios del issue contra las reglas de la épica
   (`gh issue edit`, máx. 2 vueltas) → change OpenSpec + tests en rojo `[US-n] CAk` (commit `spec(US-n)`)
   **PUERTA 2:** `openspec validate` + aprobación de una persona (spec, tests y criterios refinados)
5. Skill `/implementar US-n` (sonnet) → código en verde. Máx. 3 vueltas, solo tests afectados,
   no toca los tests. Si la spec está mal: PARA con `SPEC-DESVIADA: …`.
6. `scripts/verificar.js US-n` → `docs/qa/us-n.json` (CA↔test, tests intactos, códigos de error,
   `npm test`, `npm audit`)
7. Agente revisor (sonnet, solo lectura) → `docs/qa/us-n.md` con VEREDICTO.
   Si rechaza, vuelve al paso 5 (máx. 2 veces).
8. Solo tras APROBADO, en la rama de la historia: `openspec archive us-n-slug -y` consolida los deltas en
   `openspec/specs/` (fuente de verdad) y mueve el change a `openspec/changes/archive/`. Commit `archivar([US-n])`.
   Detalle en `/ciclo`, sección 3b.
   **PUERTA 3:** una persona acepta y fusiona el PR (`Closes #n`, CI en verde)
9. `scripts/indices.mjs` → `docs/indice-reglas.md` (regla → código → historia → spec → test → commit)
10. Al cerrar la épica: agente auditor-seguridad (opus, solo lectura) → `docs/qa/seguridad-Ex.md`
11. `scripts/evidencias.mjs` (`npm run evidencias`) → `docs/evidencias/`

## Cambios de requisitos (CR1, CR2)

Nunca se parchea código. `scripts/epica.mjs CRn` → `scripts/impacto.js` (qué reglas toca) →
skill `/cambio` (change nuevo que modifica la spec) → se sigue desde el paso 4. El change del CR se archiva
(paso 8) en la rama de la última historia que reabre; sus deltas MODIFIED se aplican sobre `openspec/specs/`.

## Subagentes (3)

- **analista** (sonnet): Read, Grep, Write. Aísla la épica entera. Redacta requisitos y criterios: es trabajo de requisitos, que ADR-006 asigna a Sonnet.
- **revisor** (sonnet): `Read, Grep, Glob, Bash(git diff *)`. Sin Edit ni Write. Quien escribe el código no lo valida. Devuelve el informe; quien lo invoca lo guarda en `docs/qa/us-n.md`.
- **auditor-seguridad** (opus): `Read, Grep, Glob, Bash(npm audit --json), Bash(git diff *)`. Sin Edit ni Write. Una vez por épica. Devuelve el informe; quien lo invoca lo guarda en `docs/qa/seguridad-Ex.md`.

### Por qué Opus en `auditor-seguridad` y Sonnet en `revisor`

- **`auditor-seguridad` (opus):** es la única decisión de seguridad final antes de cerrar una épica, y un fallo que se le escape no lo recupera ningún otro paso (ADR-006). Un fallo sutil de lógica (una validación que acepta lo que no debe, una concatenación SQL disfrazada, un detalle interno filtrado) necesita razonamiento de auditoría, no solo una lista de comprobaciones. Se invoca una vez por épica, así que el coste total es acotado. Es también la recomendación de los hints del evento para la revisión de seguridad final.
- **`revisor` (sonnet):** se invoca una vez por historia y verifica contra listas concretas: contratos de la épica, la spec, los ADR y `docs/qa/us-n.json`. No decide arquitectura. Sus decisiones se reabren con la puerta humana (PUERTA 3), así que un falso negativo se corrige en revisión, y Sonnet cubre ese nivel con menos coste que Opus en una invocación que se repite por cada historia.

## Skills y comandos

`/ciclo` (orquestador; es comando porque un subagente no lanza subagentes), `gherkin`, `/spec`,
`/implementar`, `/aprobar` (puerta 2), `reglas-dominio` (bajo demanda), `/cambio`, `memoria`.

## Reglas de dominio (ver skill `reglas-dominio`)

- Importes en céntimos.
- Hora inyectada (`now: Date`), zona `Europe/Madrid`, minutos hacia arriba.
- Errores `{code, message}` con el código literal de la épica.
- `422` = petición inválida; `409` = choca con el estado.
- Si fallan varias reglas, se devuelve la primera de la tabla.

## Prohibido

- Editar `.claude/settings.json`, `.claude/hooks/`, `.github/workflows/` o las épicas.
- IA dentro del producto.
- Que un agente apruebe su propio trabajo.
