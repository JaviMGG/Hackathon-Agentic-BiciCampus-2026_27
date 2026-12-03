# Coste y elección de modelo

Fuentes: `.claude/agents/*.md` (campo `model`), ADR-006 en `docs/decisiones.md`, `.claude/memory/lecciones.md` (LEC-001, 003 y 004) y `node .claude/hooks/budget.js report`.

## Modelo de cada pieza

| Pieza | Tipo | Modelo | Por qué |
|---|---|---|---|
| `scripts/*.mjs` (`epica`, `publicar`, `aprobar`, `indices`, `evidencias`), `scripts/impacto.js`, `verificar.js` | script | ninguno (0 €) | Tareas deterministas: no hace falta un modelo. Principio de `docs/sistema-agentes.md`: script > skill > subagente. |
| `analista` | subagente | sonnet | Requisitos → Sonnet (ADR-006). El PR #33 lo subió de haiku. LEC-004 lo comparó sobre CR1: sonnet dio 41 criterios frente a 23, con los valores de E3 y el orden de validación. Haiku bastó en E1 y E2 (LEC-001, LEC-003). |
| `revisor` | subagente | sonnet | Verifica contra listas concretas (spec, ADR, `docs/qa/us-n.json`), solo lectura. La decisión final es de una persona (puerta 3). |
| `auditor-seguridad` | subagente | opus | Una vez por épica, solo lectura y `npm audit`. Un fallo de seguridad que se le escape no lo recupera ningún otro paso (ADR-006). |
| Skills (`/spec`, `/aprobar`, `/implementar`, `/cambio`, `/ciclo`…) | skill | el de la sesión | No fijan modelo: corren en la sesión que las invoca. En los informes de presupuesto hay sesiones en los tres modelos (ver «Informes por miembro»). |

Haiku queda reservado por ADR-006 para tareas mecánicas; hoy ningún agente lo fija. Sí se usó como modelo de sesión (ver tabla por modelo abajo).

## Cifras medidas

- Analista, una ejecución cada uno (LEC-004, sobre CR1): haiku 63.444 tokens y 134 s; sonnet 46.486 tokens y 125 s. El coste en dólares de esa prueba es una estimación de LEC-004 (80 % entrada, 20 % salida, no medido): unos 0,01 $ frente a unos 0,17 $.
- Analista en sonnet sobre CR2: 39.303 tokens y 110 s (LEC-004).
- `budget.js report` no aísla el coste de los subagentes (LEC-001): mide por sesión, no por pieza. Los informes completos están en `docs/evidencias/coste-<nombre>.md`.

## Coste por paso

No se puede medir con lo que tenemos: `budget.js` registra el coste por sesión y una sesión mezcla varios pasos (LEC-001). Lo único medido por pieza es el `analista` (tokens y tiempo, arriba). Los pasos que son scripts (`aprobar`, `verificar`, `impacto`, `publicar`…) cuestan 0 $.

## Informes `budget.js report` por miembro

Fuente: `docs/evidencias/coste-<nombre>.md` (salida de `node .claude/hooks/budget.js report` en la máquina de cada uno, 2026-12-03).

| Miembro | Total ($) | % de 50 $ | Sesiones | Sesión más cara |
|---|---|---|---|---|
| Nacho | 23,76 | 48 % | 10 | 7,91 $ (Sonnet) |
| Marcos | 20,72 | 41 % | 12 | 16,51 $ (Sonnet) |
| Héctor | 12,74 | 25 % | 8 | 6,36 $ (Opus) |
| Brad | 11,77 | 24 % | 20 | 2,76 $ (Haiku) |
| Javier | 8,54 | 17 % | 16 | 5,93 $ (Haiku) |
| **Equipo** | **77,54** | **31 % de 250 $** | **66** | |

Por modelo de sesión: Sonnet 47,92 $ (37 sesiones, 62 %), Opus 15,61 $ (7 sesiones, 20 %) y Haiku 14,01 $ (22 sesiones, 18 %).

## Reflexión: qué fue caro y por qué

- **El coste se concentra en pocas sesiones.** 13 de 66 sesiones (las de 2 $ o más) suman 67,61 $, el 87 % del total; 15 sesiones costaron 0,00 $. Una sola sesión de Marcos es 16,51 $, el 21 % de todo el equipo. Lo caro son las sesiones largas en las que se trabaja con el modelo, no las piezas automatizadas.
- **El pico coincide con la llegada de los CR.** Cinco de las seis sesiones más caras terminaron el día 2 entre las 18:13 y las 20:55, la franja en la que llegaron CR1 (descargado a las 17:25) y CR2 (18:31) y se trabajaba a la vez en E3 y E4. `budget.js` no dice qué hizo cada sesión, así que es una coincidencia en el tiempo, no una medida por tarea.
- **Lo determinista cuesta 0 $.** `epica`, `publicar`, `aprobar`, `indices`, `evidencias`, `impacto`, `verificar` y `pitch` son scripts: no consumen tokens (ADR-006, principio script > skill > subagente).
- **Haiku no fue la opción barata en la práctica.** Las sesiones en Haiku costaron 14,01 $, y dos de ellas están entre las más caras (Javier 5,93 $, Héctor 3,70 $). LEC-004 estimó unos 0,01 $ para una ejecución del analista en Haiku: el coste real depende de todo lo que se hace en la sesión, no del modelo de un subagente.
- **Opus se usó en sesiones, no solo en el auditor.** ADR-006 lo reserva para el `auditor-seguridad`, pero 7 sesiones del día 3 corrieron en Opus (15,61 $: Brad 5, Javier 1 y Héctor 1). Coinciden con la franja de las auditorías de E2–E4, su corrección (PR #112) y la entrega. Ningún ADR recoge ese uso: habría que justificarlo o volver a Sonnet.
- **Presupuesto.** Nadie llegó al 70 % (aviso de ADR-003): el máximo es Nacho, con el 48 %. El equipo gastó el 31 % de lo disponible.
- **Qué mediríamos distinto:** coste por pieza y por historia. `budget.js` mide por sesión (LEC-001), y el «coste por historia» de `cifras.md` divide el total entre 29 historias, mezclando desarrollo, evidencias y pitch.
