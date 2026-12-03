# Guion del pitch (5 minutos)

Borrador. Las cifras entre `{llaves}` usan el nombre de la fila de `docs/evidencias/generados/cifras.md` (`npm run evidencias`). No se escribe ningún número en el guion que no esté en ese fichero: si cambia el repo, se regenera y se actualiza aquí.

| Tramo | Tiempo | Quién habla | Contenido |
|---|---|---|---|
| 1 · Problema e idea | 30 s | Nacho | Problema de BiciCampus y nuestra idea: agentes de desarrollo con SDD, el modelo solo donde hace falta criterio |
| 2 · Demo en vivo | 2 min | Nacho | `/ciclo` avanzando una historia y parando en una puerta humana |
| 3 · Cómo entró CR1 | 1 min | Héctor | Un cambio de requisitos entró por `/cambio` sin tocar ningún agente |
| 4 · Cifras | 1 min | Héctor | Historias, tests, coste por historia y total |
| 5 · Lecciones | 30 s | Brad o Javier | Qué no automatizamos y por qué |

## 1 · Problema e idea (30 s)

- BiciCampus es una app de patinetes y bicis con reservas, desbloqueos, tarifas e incidencias. Las reglas de negocio son las que el jurado va a mirar.
- Nuestra idea: el sistema de agentes construye la app con Spec-Driven Development. Cada regla tiene un criterio, una spec y un test antes de tocar código.
- Tenemos {agentes (.claude/agents)} agentes, {skills (.claude/skills)} skills y {scripts (scripts/)} scripts. El modelo solo se usa donde hace falta criterio; lo determinista va a scripts.

Frase de cierre: «Lo que se puede calcular, no lo pagamos en tokens».

## 2 · Demo en vivo (2 min)

- Mostrar `/ciclo` sobre una historia de E2 (préstamo).
- Parar en la puerta 2 (otra persona aprueba la PR de la spec antes de `/implementar`) y en la puerta 3 (fusionar la PR). La puerta 1 ya no existe (ADR-010): las historias se publican directo y se refinan dentro de `/spec`.
- Enseñar un test en rojo y, después, en verde.
- Si la demo falla: tener preparada una captura de la misma ejecución en `docs/pitch/` y decirlo sin disculparse.

## 3 · Cómo entró CR1 (1 min)

- CR1 es «Zonas y devolución libre»: un patinete devuelto en una zona libre pasa al estado `FUERA_DE_ESTACION`, no ocupa dock y lleva un recargo. Lo descargamos el día 2 a las 17:25 (la épica anuncia las 17:45) y a las 17:34 sus historias ya estaban publicadas.
- `npm run epica -- CR1` descarga el CR; `npm run impacto -- CR1` lista qué reglas, specs, tests e historias toca (`docs/plan/impacto-CR1.md`).
- `/cambio` crea el change de OpenSpec `cr-1-zonas-devolucion-libre`, reabre las historias en `estado.md` y deja los tests en rojo.
- Qué aprendimos (decirlo, suma credibilidad): el informe de impacto sobrestimó, porque lista historias que solo comparten un código de error con el CR. El alcance real (US-12 y US-7, más las nuevas US-9, US-10 y US-11) lo acotó una persona. Además, CR1 nos hizo tocar un agente: el analista pasó a Sonnet y se corrigió su formato de `Modifica: US-n` (LEC-004).
- Mensaje clave: los cambios entran por el mismo flujo que el resto, y las lecciones vuelven al sistema como cambios en agentes y scripts, con su commit y su test.
- No digas «ningún agente se tocó»: el `git log` de `.claude/agents/` lo desmiente.

## 4 · Cifras (1 min)

Leer solo de `cifras.md`:

- Historias: {historias} ({historias fusionadas} fusionadas).
- Tests con `[US-n]`: {tests con [US-n]}.
- Reglas en el índice: {reglas en el índice}.
- CR absorbidos: {CR absorbidos}.
- Coste total del equipo: {coste total ($)}. Coste por historia: {coste por historia ($)}. Cada persona tenía 50 $ de presupuesto.

Si una cifra no está en `cifras.md`, no se dice.

## 5 · Lecciones (30 s)

- Qué no automatizamos: decidir qué requisito cambia (lo decide una persona) y aprobar cada puerta.
- Qué cambiaríamos: {lecciones_del_equipo}. Salen de `docs/evidencias/lecciones.md`.

## Preguntas probables

Cada persona responde de su pieza. El reparto está en `docs/plan/` y en la guía del equipo.

| Pregunta | Responde |
|---|---|
| ¿Por qué un comando y no un subagente para `/ciclo`? | Nacho |
| ¿Cómo sabe el analista qué historias tocar? | Marcos |
| ¿Qué hace `indices.js` y por qué es determinista? | Brad |
| ¿Qué pasa si `impacto.js` no encuentra la regla? | Héctor |
| ¿Cómo se verifica la seguridad? | Javier |

## Antes de subir al escenario

- [ ] `docs/plan/estado.md` actualizado con las historias ya fusionadas: `cifras.md` lee de ahí, y si va por detrás da una cifra de «historias fusionadas» falsa.
- [ ] Cada miembro ha dejado su `docs/evidencias/coste-<nombre>.md` (salida de `budget.js report`): sin ellos, `cifras.md` da 0,00 $ de coste.
- [ ] `npm run evidencias` ejecutado en el commit que se va a congelar, y `docs/evidencias/generados/` commiteado.
- [ ] Todas las cifras del guion coinciden con `cifras.md`.
- [ ] La demo se ha ensayado al menos una vez con el repo limpio.
- [ ] Hay una captura de respaldo de la demo.
