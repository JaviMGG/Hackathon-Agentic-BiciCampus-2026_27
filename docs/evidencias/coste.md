# Coste y elección de modelo

Fuentes: `.claude/agents/*.md` (campo `model`), ADR-006 en `docs/decisiones.md`, `.claude/memory/lecciones.md` (LEC-001, 003 y 004) y `node .claude/hooks/budget.js report`.

## Modelo de cada pieza

| Pieza | Tipo | Modelo | Por qué |
|---|---|---|---|
| `scripts/*.mjs` (`epica`, `publicar`, `aprobar`, `indices`, `evidencias`), `scripts/impacto.js`, `verificar.js` | script | ninguno (0 €) | Tareas deterministas: no hace falta un modelo. Principio de `docs/sistema-agentes.md`: script > skill > subagente. |
| `analista` | subagente | sonnet | Requisitos → Sonnet (ADR-006). El PR #33 lo subió de haiku. LEC-004 lo comparó sobre CR1: sonnet dio 41 criterios frente a 23, con los valores de E3 y el orden de validación. Haiku bastó en E1 y E2 (LEC-001, LEC-003). |
| `revisor` | subagente | sonnet | Verifica contra listas concretas (spec, ADR, `docs/qa/us-n.json`), solo lectura. La decisión final es de una persona (puerta 3). |
| `auditor-seguridad` | subagente | opus | Una vez por épica, solo lectura y `npm audit`. Un fallo de seguridad que se le escape no lo recupera ningún otro paso (ADR-006). |
| Skills (`/spec`, `/aprobar`, `/implementar`, `/cambio`, `/ciclo`…) | skill | el de la sesión | No fijan modelo: corren en la sesión que las invoca. En el informe de presupuesto, todas las sesiones son Sonnet 5.5. |

Haiku queda reservado por ADR-006 para tareas mecánicas; hoy ningún agente lo usa.

## Cifras medidas

- Analista, una ejecución cada uno (LEC-004, sobre CR1): haiku 63.444 tokens y 134 s; sonnet 46.486 tokens y 125 s. El coste en dólares de esa prueba es una estimación de LEC-004 (80 % entrada, 20 % salida, no medido): unos 0,01 $ frente a unos 0,17 $.
- Analista en sonnet sobre CR2: 39.303 tokens y 110 s (LEC-004).
- `budget.js report` de esta máquina (Nacho) en el momento de escribir: 15,09 $ de 50 $ (30 %), 8 sesiones, todas Sonnet 5.5. No aísla el coste de los subagentes (LEC-001).
- Los informes del resto del equipo no están en el repo: cada miembro debe pegar el suyo abajo.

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

## Informes `budget.js report` por miembro (pegar)

| Miembro | Total ($) | Sesiones | Fecha |
|---|---|---|---|
| Nacho | 15,09 | 8 | 2026-12-02 |
| | | | |
