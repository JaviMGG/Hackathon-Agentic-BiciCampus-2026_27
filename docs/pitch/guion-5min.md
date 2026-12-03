# Guion del pitch · 5 minutos

Estructura: hook → problema → sistema → demo → evidencia → cierre. Unas 650 palabras habladas.

Todas las cifras salen del repo; la fuente está en la tabla del final. **[VERIFICAR]** marca lo que no está en el repo y hay que confirmar antes de subir al escenario. Diapositivas: `docs/pitch/presentacion.html` (`npm run evidencias && npm run pitch`).

| Tramo | Tiempo | Quién | Diapositiva |
|---|---|---|---|
| 1 · Hook | 0:00–0:20 | Nacho [VERIFICAR] | 1 · Portada |
| 2 · Problema | 0:20–0:55 | Nacho [VERIFICAR] | 1 · Portada |
| 3 · Sistema | 0:55–2:10 | Nacho y Marcos [VERIFICAR] | 2 · Diagrama, 3 · Piezas |
| 4 · Demo | 2:10–3:40 | Nacho [VERIFICAR] | 8 · Demo |
| 5 · Evidencia | 3:40–4:40 | Héctor y Javier [VERIFICAR] | 5 · Trazabilidad, 6 · Guardarraíles, 7 · CR, 9 · Cifras |
| 6 · Cierre | 4:40–5:00 | Brad [VERIFICAR] | 12 · Equipo |

El reparto de quién habla sale del guion anterior (`docs/pitch/guion.md`); confirmadlo entre vosotros.

---

## 1 · Hook (20 s)

> «El día 2, a las 18:31, descargamos un cambio de requisitos que cruzaba cuatro partes de la aplicación. Seis minutos después, a las 18:37, el sistema ya tenía escritas sus 8 historias con 49 criterios de aceptación. Nadie tocó el código para meterlo. Así trabaja el sistema que hemos construido.»

## 2 · Problema (35 s)

> «BiciCampus tiene reglas de negocio muy precisas: batería mínima del 20 %, minutos redondeados hacia arriba, importes en céntimos, el orden exacto en que se devuelven los errores. Y los requisitos cambian a mitad de proyecto: en este hackathon llegaron 2 cambios de requisitos.
>
> Un agente que escribe código sin más se equivoca en los bordes y nadie lo nota. Nuestro problema no era escribir código, era poder demostrar que cada regla está implementada, probada y revisada por alguien distinto de quien la escribió.»

## 3 · Sistema (75 s)

*Diapositiva 2: diagrama.*

> «Este es el flujo. `/ciclo` coge una épica y la lleva de principio a fin. Los colores importan: verde es un script, azul es IA y rojo es una persona.
>
> Un script descarga la épica. El agente `analista`, en Sonnet, la convierte en historias con criterios Gherkin; solo recibe la ruta del fichero y devuelve una línea. Otro script publica los issues. `/spec` escribe la spec de OpenSpec y los tests en rojo, antes de que exista el código.
>
> Aquí está la primera puerta humana: otra persona aprueba la spec. Luego `/implementar` pone los tests en verde, con un máximo de 3 vueltas y sin poder tocar los tests. Un script comprueba que los tests no han cambiado desde la spec. Un revisor independiente, en solo lectura, da el veredicto. Y la segunda puerta: otra persona fusiona.»

*Diapositiva 3: piezas.*

> «La regla de diseño es una: cada tarea va a la pieza más barata que la haga bien. Tenemos 11 scripts, que cuestan 0 dólares, 14 skills y solo 3 subagentes: el analista, el revisor y el auditor de seguridad, este último en Opus porque un fallo de seguridad que se le escape no lo recupera ningún otro paso.»

## 4 · Demo (90 s)

*En directo. Diapositiva 8 de respaldo si falla.*

1. **`/ciclo` sobre una historia** hasta que se para en la puerta 2. **[VERIFICAR]** Las 29 historias están fusionadas: no queda ninguna real en `spec-aprobada` ni `aprobada`. Hay que preparar y ensayar una historia de demostración (o una rama con una historia reabierta) antes del pitch.
2. **Enseñar el test en rojo** `[US-n] CAk` y, tras `/implementar`, en verde. **[VERIFICAR]** qué historia y qué test.
3. **La app funcionando** con los tres roles: usuario (estaciones y préstamo), operario (incidencias y tareas) y gestor (panel de flota). Capturas de respaldo en `docs/pitch/capturas/`.

> Si falla: «Esto es lo que habríais visto», diapositiva 8, sin disculparse.

> «Lo que quiero que veáis es que el sistema se para solo. No avanza hasta que una persona distinta aprueba. Y la app que habéis visto no lleva IA: la IA está en cómo la construimos.»

## 5 · Evidencia (60 s)

*Diapositiva 9: cifras. Leer solo lo que hay en pantalla.*

> «29 historias, las 29 fusionadas en `main`. 283 tests con el identificador de su historia en el nombre, y 39 reglas de las épicas trazadas hasta su test y su commit en un índice que genera un script.»

*Diapositiva 5: trazabilidad.*

> «Un ejemplo: la regla E2 R5, batería mínima. Va a la historia US-6, criterio CA7, a su spec, a su test y al commit que la implementa. Y la PR la aprobó y la fusionó gente distinta del autor.»

*Diapositiva 6: guardarraíles.*

> «El revisor no es decorativo: rechazó US-3, US-7, US-11, US-18 y US-26 al menos una vez. US-11 dos veces. El auditor de seguridad aprobó las cuatro épicas con npm audit a 0 vulnerabilidades, después de que corrigiéramos sus hallazgos con tests nuevos.»

*Diapositiva 7: CR.*

> «Y lo que aprendimos: nuestro script de impacto busca por código de error, así que no encontró los cambios que no tienen código. El alcance real de cada CR lo cerró el analista, y una persona.»

*Diapositiva 9: coste.*

> «Todo esto costó 77,54 dólares para los cinco, el 31 % del presupuesto. Nadie pasó del 48 %.»

## 6 · Cierre (20 s)

*Diapositiva 12.*

> «Cinco personas, cada una dueña de una pieza del sistema: orquestación, requisitos, implementación, calidad y cambio. Lo que se puede calcular no lo pagamos en tokens, y lo que hay que decidir lo decide una persona. Gracias.»

---

## Fuentes de cada dato

| Dato del guion | Fuente en el repo |
|---|---|
| CR2 descargado 18:31, cruza E1, E2, E4 y CR1 | commit `c0d7e0b` («descarga (18:31:25)»), `docs/evidencias/cambios-requisitos.md` |
| Borrador del analista a las 18:37, 8 historias, 49 criterios | commit `c0d7e0b` (02-dic 18:37 +0100), `.claude/memory/lecciones.md` (LEC-004) |
| 2 cambios de requisitos | `docs/evidencias/generados/cifras.md` («CR absorbidos») |
| Batería mínima 20 % | `docs/epicas/E2.md:47`, `apps/api/src/domain/desbloqueo.ts:39` |
| Céntimos, minutos hacia arriba, orden de errores | `CLAUDE.md` («Reglas de dominio») |
| Analista en Sonnet, recibe una ruta y devuelve una línea | `.claude/agents/analista.md` |
| Máximo 3 vueltas, sin tocar tests | `docs/evidencias/sistema-agentes.md` («Guardarraíles») |
| Revisor solo lectura | `.claude/agents/revisor.md` (`tools: Read, Grep, Glob, Bash(git diff *)`) |
| 11 scripts, 14 skills, 3 subagentes | `docs/evidencias/generados/cifras.md` |
| Auditor en Opus y por qué | `.claude/agents/auditor-seguridad.md`, `docs/evidencias/sistema-agentes.md` (ADR-006) |
| 29/29 historias, 283 tests, 39 reglas | `docs/evidencias/generados/cifras.md` |
| E2 R5 → US-6 → CA7 → spec → test → commit | `docs/evidencias/trazabilidad.md` («Ejemplo completo») |
| Rechazos del revisor (US-3, US-7, US-11 ×2, US-18, US-26) | `git log --grep=RECHAZADO`; US-3 en `docs/decisiones.md` (ADR-009) |
| Auditorías E1–E4 APROBADO, npm audit 0 | `docs/qa/seguridad-E1.md` a `seguridad-E4.md` |
| Hallazgos corregidos con tests nuevos | PR #112, `docs/qa/seguridad-seguimiento.md` |
| `impacto.js` no encuentra cambios sin código | `docs/evidencias/cambios-requisitos.md` («Qué aprendimos») |
| 77,54 $, 31 %, máximo 48 % | `docs/evidencias/coste.md`, `generados/cifras.md` |
| Reparto de piezas por persona | `docs/evidencias/sistema-agentes.md` («Reparto del equipo») |

## Pendiente antes del pitch

- Horas de CR1 corregidas en el repo: descarga 17:25, historias publicadas 17:34 y `/cambio` 21:36 (antes ponía 20:36, que era UTC). El hook usa CR2 porque sus horas son las más limpias: descarga 18:31 y borrador del analista 18:37.
- [VERIFICAR] Por qué descargamos CR1 a las 17:25 si la épica anuncia la publicación a las 17:45. Puede que la wiki lo publicara antes; si el jurado pregunta, que responda Marcos.

- [VERIFICAR] Quién dice cada tramo.
- [VERIFICAR] Historia y test para la demo en vivo; ensayarla al menos una vez con el repo limpio.
- [VERIFICAR] Que el cronómetro da 5:00 en voz alta: el tramo 5 es el más denso; si no cabe, quitar la frase de `impacto.js`.
- Regenerar cifras y diapositivas justo antes de congelar: `npm run evidencias && npm run pitch`. Si cambia alguna cifra, cambiarla aquí.
