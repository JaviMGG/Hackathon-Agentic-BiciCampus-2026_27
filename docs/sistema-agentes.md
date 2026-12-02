# Sistema de agentes (BiciCampus)

> Diseño del equipo. Algunas piezas (scripts, skills, agentes, `.claude/memory/INDEX.md`) todavía no existen; se crean según avanza el proyecto.

Principio: cada tarea va a la pieza más barata que la haga bien.
Script (0 $) > skill (sesión actual) > subagente (solo por aislamiento o independencia).
Las piezas se pasan rutas de fichero, nunca contenido. Antes de decidir algo, lee
`.claude/memory/INDEX.md` y abre solo la entrada que necesites.

## Flujo (lo lanza `/ciclo <épica|CR>` y retoma desde `docs/plan/estado.md`)

1. `scripts/epica.js Ex` → `docs/epicas/Ex.md`
2. Agente analista (haiku) + skill `gherkin` → `docs/historias/Ex.md` (ESTADO: PENDIENTE)
   **PUERTA 1:** una persona cambia a `ESTADO: APROBADO`
3. `scripts/publicar.js Ex` → issues `[US-n]` con labels + `estado.md` (se niega sin APROBADO).
   `/clear`. Cada historia en su rama `us-n-slug`.
4. Skill `/spec US-n` (sonnet) → change OpenSpec + tests en rojo `[US-n] CAk` (commit `spec(US-n)`)
   **PUERTA 2:** `openspec validate` + aprobación de una persona
5. Skill `/implementar US-n` (sonnet) → código en verde. Máx. 3 vueltas, solo tests afectados,
   no toca los tests. Si la spec está mal: PARA con `SPEC-DESVIADA: …`.
6. `scripts/verificar.js US-n` → `docs/qa/us-n.json` (CA↔test, tests intactos, códigos de error,
   `npm test`, `npm audit`)
7. Agente revisor (sonnet, solo lectura) → `docs/qa/us-n.md` con VEREDICTO.
   Si rechaza, vuelve al paso 5 (máx. 2 veces).
   **PUERTA 3:** una persona acepta y fusiona el PR (`Closes #n`, CI en verde)
8. `scripts/indices.js` → `docs/indice-reglas.md` (regla → código → historia → spec → test → commit)
9. Al cerrar la épica: agente auditor-seguridad (sonnet, solo lectura) → `docs/qa/seguridad-Ex.md`
10. `scripts/evidencias.js` + skill `entrega` → `docs/evidencias/`

## Cambios de requisitos (CR1, CR2)

Nunca se parchea código. `scripts/epica.js CRn` → `scripts/impacto.js` (qué reglas toca) →
skill `/cambio` (change nuevo que modifica la spec) → se sigue desde el paso 4.

## Subagentes (3)

- **analista** (haiku): Read, Grep, Write. Aísla la épica entera.
- **revisor** (sonnet): `Read, Grep, Glob, Bash(git diff *)`. Sin Edit ni Write. Quien escribe el código no lo valida. Devuelve el informe; quien lo invoca lo guarda en `docs/qa/us-n.md`.
- **auditor-seguridad** (sonnet): `Read, Grep, Glob, Bash(npm audit *), Bash(git diff *)`. Sin Edit ni Write. Una vez por épica. Devuelve el informe; quien lo invoca lo guarda en `docs/qa/seguridad-Ex.md`.

### Por qué Sonnet en `revisor` y en `auditor-seguridad`

Ambos agentes son de solo lectura y verifican contra listas concretas: contratos de la épica, la spec, los ADR, `docs/qa/us-n.json`, o patrones conocidos (zod, SQL preparado, secretos, `npm audit`). No generan código ni deciden arquitectura, así que el razonamiento que hace falta es de verificación, no de diseño. Sonnet cubre ese nivel y cuesta menos que Opus por invocación.

- **`revisor` (sonnet):** se invoca una vez por historia. Sus decisiones (APROBADO o RECHAZADO) se reabren con una puerta humana (PUERTA 3), así que un falso negativo se corrige en revisión.
- **`auditor-seguridad` (sonnet):** se invoca una vez por épica. Se cambió desde Opus (ADR-006) porque su trabajo es una comprobación sistemática de una lista cerrada, y porque el coste de Opus no se justifica para una auditoría de solo lectura sobre un código de tamaño acotado. **Riesgo asumido:** un fallo sutil de lógica de seguridad puede pasar desapercibido. Se mitiga con la PUERTA 3 y con `npm audit` determinista, y se revisa si el informe de presupuesto (`node .claude/hooks/budget.js report`) o un hallazgo posterior lo pide.

## Skills y comandos

`/ciclo` (orquestador; es comando porque un subagente no lanza subagentes), `gherkin`, `/spec`,
`/implementar`, `reglas-dominio` (bajo demanda), `/cambio`, `memoria`, `entrega`.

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
