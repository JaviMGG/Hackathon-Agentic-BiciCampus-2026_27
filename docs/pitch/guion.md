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
- Parar en la puerta 1 (aprobar historias) y en la puerta 2 (aprobar el change antes de `/implementar`).
- Enseñar un test en rojo y, después, en verde.
- Si la demo falla: tener preparada una captura de la misma ejecución en `docs/pitch/` y decirlo sin disculparse.

## 3 · Cómo entró CR1 (1 min)

- CR1 cambia el umbral de batería de 20 % a 25 % (E2.R5).
- `npm run epica -- CR1` descarga el CR; `npm run impacto -- CR1` lista qué reglas, specs, tests e historias toca.
- `/cambio` crea el change de OpenSpec con deltas MODIFIED, reabre las historias en `estado.md` y deja los tests en rojo.
- Mensaje clave: ningún agente se tocó. Los cambios entran por el mismo flujo que el resto.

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

- [ ] `npm run evidencias` ejecutado en el commit que se va a congelar.
- [ ] Todas las cifras del guion coinciden con `cifras.md`.
- [ ] La demo se ha ensayado al menos una vez con el repo limpio.
- [ ] Hay una captura de respaldo de la demo.
