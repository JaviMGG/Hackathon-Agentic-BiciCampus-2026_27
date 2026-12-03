# Sistema de agentes

Evidencia del criterio A (diseño del sistema). Fuentes: `docs/sistema-agentes.md` (diseño), `.claude/agents/*.md`, `.claude/skills/*/SKILL.md`, `.claude/commands/ciclo.md`, `.claude/settings.json`, `docs/decisiones.md` (ADR-005, 006 y 010) y `.claude/memory/INDEX.md`.

**Diagrama:** `docs/evidencias/diagrama_agentes_final.drawio` (editable en diagrams.net). Muestra el flujo `/ciclo` con el responsable de cada paso, las dos puertas humanas y los topes de reintento.

## Principio

Cada tarea va a la pieza más barata que la haga bien: **script (0 $) > skill (sesión actual) > subagente** (solo cuando hace falta aislar contexto o que la revisión sea independiente). Las piezas se pasan **rutas de fichero, nunca contenido**. Antes de decidir algo, se lee `.claude/memory/INDEX.md` y se abre solo la entrada necesaria.

## Flujo

`/ciclo <épica|CR>` lo orquesta y retoma desde `docs/plan/estado.md`. Hay **dos puertas humanas**: la spec (puerta 2) y el merge (puerta 3). La puerta 1 se eliminó por feedback del stakeholder (ADR-010): las historias se publican directo y el refinado de criterios pasa a `/spec`.

| Paso | Pieza | Tipo | Entrada | Salida |
|---|---|---|---|---|
| 1 | `scripts/epica.mjs` | script | id de épica o CR | `docs/epicas/Ex.md` |
| 2 | `analista` + skill `gherkin` | subagente | ruta `docs/epicas/Ex.md` | `docs/historias/Ex.md` |
| 3 | `scripts/publicar.mjs` | script | `docs/historias/Ex.md` | issues `[US-n]` + filas en `estado.md` |
| 4 | `/spec US-n` | skill | issue de la historia | change de OpenSpec + tests en rojo `[US-n] CAk` |
| **Puerta 2** | `/aprobar US-n` + persona | script + humano | PR de la spec | `spec-aprobada` en `estado.md` |
| 5 | `/implementar US-n` | skill | change y tests de la historia | código en verde (máx. 3 vueltas, sin tocar tests) |
| 6 | `verificar.js` | script | `US-n` | `docs/qa/us-n.json` |
| 7 | `revisor` | subagente | `US-n` y `docs/qa/us-n.json` | `docs/qa/us-n.md` con VEREDICTO |
| **Puerta 3** | persona | humano | PR con CI en verde | fusión a `main` |
| 8 | `scripts/indices.mjs` | script | épicas, specs, tests | `docs/indice-reglas.md` |
| 9 | `auditor-seguridad` | subagente | épica `Ex` | `docs/qa/seguridad-Ex.md` |
| 10 | `scripts/evidencias.mjs` | script | repo | `docs/evidencias/generados/` |

El paso 9 se hace una vez por épica, al cerrarla. Si el revisor rechaza, se vuelve al paso 5 (máx. 2 veces). Si se agota un tope, el sistema **para y decide una persona** (ADR-005).

## Cambios de requisitos

Nunca se parchea código. `scripts/epica.mjs CRn` → `scripts/impacto.js` (qué reglas, specs y tests toca) → skill `/cambio` (change nuevo que modifica la spec existente, reabre historias, deja tests en rojo) → se continúa desde el paso 4. Detalle de CR1 y CR2 en `cambios-requisitos.md`.

## Subagentes

| Agente | Modelo | Herramientas | Por qué existe como subagente |
|---|---|---|---|
| `analista` | sonnet | `Read, Grep, Write` | Aísla la épica entera del contexto del orquestador; quien lo llama solo recibe una línea. |
| `revisor` | sonnet | `Read, Grep, Glob, Bash(git diff *)` | Independencia: quien escribe el código no lo valida (ADR-005). Solo lectura. |
| `auditor-seguridad` | opus | `Read, Grep, Glob, Bash(npm audit --json), Bash(git diff *)` | Independencia y razonamiento de auditoría. Solo lectura. |

Los dos agentes de revisión no tienen `Edit` ni `Write`: devuelven el informe y **quien los invoca lo guarda**. `/ciclo` es un comando y no un subagente porque un subagente no lanza subagentes.

## Elección de modelo (ADR-006)

| Modelo | Uso | Pieza |
|---|---|---|
| Ninguno (0 $) | Tareas deterministas | `epica`, `publicar`, `aprobar`, `indices`, `evidencias`, `impacto`, `verificar` |
| Haiku | Tareas mecánicas | Reservado; hoy ninguna pieza lo fija |
| Sonnet (por defecto) | Requisitos, specs, código, revisión | `analista`, `revisor` y las skills (corren en la sesión que las invoca) |
| Opus | Solo decisiones difíciles | `auditor-seguridad`: un fallo de seguridad que se le escape no lo recupera ningún otro paso, y se invoca una vez por épica, así que el coste está acotado |

Dos decisiones con medida: el analista subió de Haiku a Sonnet tras compararlos sobre CR1 (41 criterios frente a 23, con los valores de E3 y el orden de validación; LEC-004). Haiku bastó en E1 y E2 (LEC-001 y LEC-003). Cifras y reflexión de coste en `coste.md`.

## Skills y comandos

| Pieza | Función |
|---|---|
| `/ciclo` (comando) | Orquestador. Decide el siguiente paso y se para en las puertas. |
| `/spec` | Refina los criterios del issue y crea el change de OpenSpec y los tests en rojo. No escribe código de producción. |
| `/aprobar` | Puerta 2. Comprueba en GitHub que **otra persona** ha aprobado la PR. Nunca aprueba por nadie. |
| `/implementar` | Implementa hasta verde sin tocar tests ni spec. Si la spec está mal, PARA con `SPEC-DESVIADA`. |
| `/cambio` | Absorbe un CR ya descargado y con informe de impacto. |
| `gherkin` | Plantilla de criterios de aceptación con su código de error. |
| `reglas-dominio` | Convenciones transversales (céntimos, hora inyectada, 409/422, orden de errores). Se carga bajo demanda. |
| `memoria` | Añade una ADR, convención o lección al índice compartido. |

## Memoria

`.claude/memory/INDEX.md` es un índice de una línea por entrada (`[ID] etiquetas | resumen | ruta`). Las ADR viven en `docs/decisiones.md` y las lecciones en `.claude/memory/lecciones.md`. `scripts/indices.mjs` comprueba que cada fichero de memoria tenga su línea en el índice. Las lecciones vuelven al sistema como cambios en agentes y scripts (por ejemplo, LEC-004 corrigió `analista.md` y `publicar.mjs`).

## Guardarraíles

- **Puertas humanas:** nadie aprueba su propio trabajo. La puerta 2 exige un Approve de una persona distinta del autor de la PR.
- **Reintentos acotados:** máx. 2 vueltas al refinar criterios, 3 en `/implementar` y 2 tras un rechazo del revisor, y después decide una persona (ADR-005).
- **Tests intactos:** `verificar.js` comprueba que los tests no han cambiado desde la spec y que cada criterio tiene su test.
- **Permisos:** `.claude/settings.json` define 47 reglas `deny` (`sudo`, `ssh`, `git push --force`, `npm publish`…) y `disableBypassPermissionsMode`.
- **Presupuesto:** el hook `budget.js` avisa al empezar la sesión (con aviso reforzado desde el 70 %), alimenta la barra de estado y, por encima del 90 %, pide confirmación humana antes de lanzar un subagente (`PreToolUse` sobre `Task|Agent`).

## Reparto del equipo

Según el diagrama y `scripts/evidencias.mjs`: Nacho (orquestación: `epica`, `/spec`, `/ciclo`), Marcos (requisitos: `analista`, `publicar`), Brad (implementación: `/implementar`, `indices`), Javier (calidad: `verificar`, `revisor`, `auditor-seguridad`) y Héctor (cambio y entrega: `impacto`, `/cambio`, `evidencias`).

## Límites conocidos

- ADR-006 sigue en estado «Propuesta» en `docs/decisiones.md`.
- El informe de impacto sobrestima: lista historias que solo comparten un código de error con el CR, y el alcance real lo acota una persona (ver `cambios-requisitos.md`).
- Ningún hook impide editar las rutas protegidas (`settings.json`, `.github/workflows/`…): esa protección depende de las reglas `deny` y de la revisión humana en la puerta 3.
