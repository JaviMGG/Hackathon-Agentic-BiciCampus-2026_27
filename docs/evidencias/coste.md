# Coste y elección de modelo

Fuentes: `.claude/agents/*.md` (campo `model`), ADR-006 en `docs/decisiones.md`, `.claude/memory/lecciones.md` (LEC-001, 003 y 004) y `node .claude/hooks/budget.js report`.

## Modelo de cada pieza

| Pieza | Tipo | Modelo | Por qué |
|---|---|---|---|
| `scripts/*.mjs` (`epica`, `publicar`, `aprobar`, `indices`, `evidencias`), `scripts/impacto.js`, `verificar.js` | script | ninguno (0 €) | Tareas deterministas: no hace falta un modelo. Principio de `docs/sistema-agentes.md`: script > skill > subagente. |
| `analista` | subagente | sonnet | Requisitos → Sonnet (ADR-006). El PR #33 lo subió de haiku. LEC-004 lo comparó sobre CR1: sonnet dio 41 criterios frente a 23, con los valores de E3 y el orden de validación. Haiku bastó en E1 y E2 (LEC-001, LEC-003). |
| `revisor` | subagente | sonnet | Verifica contra listas concretas (spec, ADR, `docs/qa/us-n.json`), solo lectura. La decisión final es de una persona (puerta 3). |
| `auditor-seguridad` | subagente | opus | Una vez por épica, solo lectura y `npm audit`. Un fallo de seguridad que se le escape no lo recupera ningún otro paso (ADR-006). |
| Skills (`/spec`, `/aprobar`, `/implementar`, `/cambio`, `/ciclo`…) | skill | el de la sesión | No fijan modelo: corren en la sesión que las invoca. En el informe de presupuesto, casi todas las sesiones son Sonnet 5.5; la excepción es una sesión de Haiku 5.5 de Héctor (3,70 $, ver reflexión). |

Haiku queda reservado por ADR-006 para tareas mecánicas; hoy ningún agente lo usa.

## Cifras medidas

- Analista, una ejecución cada uno (LEC-004, sobre CR1): haiku 63.444 tokens y 134 s; sonnet 46.486 tokens y 125 s. El coste en dólares de esa prueba es una estimación de LEC-004 (80 % entrada, 20 % salida, no medido): unos 0,01 $ frente a unos 0,17 $.
- Analista en sonnet sobre CR2: 39.303 tokens y 110 s (LEC-004).
- `budget.js report` no aísla el coste de los subagentes (LEC-001): mide por sesión, no por pieza. Los informes completos están en `docs/evidencias/coste-<nombre>.md`.
- Los informes de Brad, Javier y Marcos aún no están en el repo (ver tabla por miembro).

## Coste por paso (rellenar)

| Paso | Pieza | Modelo | Tokens | Coste ($) | Fuente / nota |
|---|---|---|---|---|---|
| Publicar historias | `analista` + `publicar.mjs` | sonnet | | | |
| Refinar criterios y spec | `/spec` | sesión | | | |
| Puerta 2 | `/aprobar` (script) | — | 0 | 0 | |
| Implementar | `/implementar` | sesión | | | |
| Verificar | `verificar.js` (script) | — | 0 | 0 | |
| Revisión | `revisor` | sonnet | | | |
| Auditoría por épica | `auditor-seguridad` | opus | | | |
| Cambio de requisitos | `/cambio` + `impacto.js` | sesión | | | |

## Informes `budget.js report` por miembro

Fuente: `docs/evidencias/coste-<nombre>.md`. El total del equipo solo es válido cuando estén los cinco.

| Miembro | Total ($) | % de 50 $ | Sesiones | Fecha del informe | Estado |
|---|---|---|---|---|---|
| Nacho | 23,76 | 48 % | 10 | 2026-12-03 | en `main` |
| Héctor | 5,59 | 11 % | 7 | 2026-12-02/03 | en `main`; desactualizado (la máquina marca hoy 6,64 $) |
| Brad | | | | | pendiente |
| Javier | | | | | pendiente |
| Marcos | | | | | pendiente |
| **Parcial (2 de 5)** | **29,34** | | 17 | | no usar como total del equipo |

## Reflexión: qué fue caro y por qué

Con los datos de dos de cinco miembros (a completar cuando lleguen los demás):

- **El coste se concentra en pocas sesiones, no en el uso repartido.** Nacho: 4 de 10 sesiones suman 22,42 $ de 23,76 $ (7,91 $, 6,23 $, 4,16 $ y 4,12 $). Héctor: una sola sesión es 3,70 $ de 5,59 $. Las sesiones largas de trabajo interactivo pesan más que cualquier pieza automatizada.
- **Lo determinista cuesta 0 $.** `epica`, `publicar`, `aprobar`, `indices`, `evidencias`, `impacto` y `verificar` son scripts: no consumen tokens (ADR-006, principio script > skill > subagente).
- **La estimación de LEC-004 se quedó corta.** Estimó unos 0,01 $ para una ejecución de haiku del analista, pero la sesión de Haiku 5.5 de Héctor (2026-12-02 17:44) costó 3,70 $ en `budget.js report`. No sabemos qué hizo esa sesión además del analista, así que no atribuimos el coste solo al modelo: la lección es que el coste por sesión no se puede deducir de los tokens de un subagente.
- **Haiku no fue la opción barata en la práctica.** Es la sesión más cara de Héctor; el ahorro de ADR-006 no se ha visto en las cifras medidas. Habría que repetir la comparación con la medición de coste por pieza, no por sesión.
- **Presupuesto.** Con los datos disponibles nadie ha pasado del 70 % (umbral de aviso de ADR-003): el más alto es Nacho, al 48 %.
- **Qué mediríamos distinto:** coste por historia con las piezas separadas. Hoy el «coste por historia» de `cifras.md` divide el total entre 29 historias y mezcla desarrollo, evidencias y pitch.
