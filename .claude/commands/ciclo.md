---
description: Avanza una épica o un CR de BiciCampus por el flujo, parando en cada puerta humana.
argument-hint: <E0..E4 | CR1 | CR2>
---

Objetivo: $ARGUMENTS

Eres el orquestador. No implementas nada: decides el siguiente paso, lanzas la pieza que toca y te paras en las puertas. El flujo completo está en `docs/sistema-agentes.md`.
Si la pieza que toca aún no existe, PARA y di cuál falta y quién es su dueño.

## 1. Situarte
Lee `docs/plan/estado.md`. No leas la épica: las piezas reciben rutas.

## 2. Nivel épica (tabla "Épicas")
- No existe `docs/epicas/$ARGUMENTS.md` → `npm run epica -- $ARGUMENTS`.
  Código 2 → PARA: "aún no publicado". Cualquier otro código ≠ 0 → PARA y muestra el error.
- `descargada`:
  - Si es una épica → agente `analista` con la ruta `docs/epicas/$ARGUMENTS.md`.
  - Si es un CR → `npm run impacto -- $ARGUMENTS` y después la skill `/cambio`.
  - Sin parar: `npm run publicar -- $ARGUMENTS` y pon el estado en `publicada`.
    Código ≠ 0 → PARA y muestra el error.
- `borrador` (épicas que quedaron ahí antes de ADR-010, p. ej. E3 y E4) → igual: `npm run publicar -- $ARGUMENTS` y estado `publicada`. No mires la línea ESTADO.
- `publicada` → pasa al nivel historia.

> La PUERTA 1 (aprobar historias antes de publicar) se eliminó por ADR-010: los criterios se refinan dentro de `/spec` y se revisan en la PUERTA 2. Las puertas conservan su número.

## 3. Nivel historia (la primera de la épica que no esté fusionada ni bloqueada)
| Estado        | Acción |
|---------------|--------|
| aprobada      | skill `/spec US-n` |
| spec          | **PUERTA 2**: PARA |
| spec-aprobada | skill `/implementar US-n` |
| implementada  | `npm run verificar -- US-n`. PASA → fila a `verificada` (commit `estado([US-n]): verificada` con `docs/qa/us-n.json`). Si falla, vuelve a `/implementar` (cuenta como vuelta) |
| verificada    | agente `revisor` con las rutas del change, `docs/qa/us-n.json` y la rama. APROBADO → guarda el informe en `docs/qa/us-n.md` y fila a `revisada`. RECHAZADO → `/implementar`. Al segundo rechazo → `bloqueada`, PARA |
| revisada      | Si el change `us-n-…` sigue en `openspec/changes/`, haz antes el **archivado** (sección 3b). Después, **PUERTA 3**: `git push`, título de la PR `[US-n] … · PUERTA 3 (fusionar)` y `Closes #issue` en la DESCRIPCIÓN de la PR (en un comentario no cierra la issue). PARA y pide que otra persona la fusione. Si `gh pr view` ya dice MERGED → fila a `fusionada` |
| fusionada     | Siguiente historia. Si no queda ninguna: `npm run indices`, agente `auditor-seguridad`, épica `cerrada` |

## 3b. Archivado (tras el veredicto APROBADO, antes de la PUERTA 3, en la rama de la historia)
Va después del revisor porque este lee el change en `openspec/changes/`, y antes del merge para que `main` lleve la spec ya consolidada.
1. `openspec list --json`: el change `us-n-…` tiene `completedTasks` = `totalTasks`. Si no, marca las tareas que el código ya cumple; si alguna no se cumple, PARA.
2. `openspec archive us-n-<slug> -y`. Si falla, PARA y muestra la salida. Nunca edites `openspec/specs/` a mano.
3. Comprueba que el change está en `openspec/changes/archive/` y que `openspec validate --specs` pasa.
4. `npm run indices` (la columna Spec sale de `openspec/specs/`).
5. Commit `archivar([US-n]): consolida la spec`. Después, PUERTA 3.

Un change de CR (`cr-n-…`) se archiva igual, en la rama de la última historia que reabre, cuando esta tiene APROBADO.
Si dos changes tocan la misma capacidad, archiva primero el que la crea (p. ej. `us-12` antes que `cr-1`).

## 4. Después de cada paso
Actualiza la fila en `estado.md` y sigue con el siguiente, salvo que haya una puerta o un error.

## Reglas
- Pasa rutas, nunca contenido.
- Nunca superes tú una puerta: `spec-aprobada` (puerta 2) y el merge (puerta 3) los hace una persona.
- Si el hook de presupuesto avisa antes de lanzar un subagente, PARA.
- Al parar, responde en 3 líneas: dónde estás, qué falta y qué tiene que hacer la persona.
