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
  - Pon el estado en `borrador`.
- `borrador` → lee la línea ESTADO de `docs/historias/$ARGUMENTS.md`.
  Si no es `ESTADO: APROBADO` → **PUERTA 1**: PARA y pide la aprobación.
  Si lo es → `npm run publicar -- $ARGUMENTS`.
- `publicada` → pasa al nivel historia.

## 3. Nivel historia (la primera de la épica que no esté fusionada ni bloqueada)
| Estado        | Acción |
|---------------|--------|
| aprobada      | skill `/spec US-n` |
| spec          | **PUERTA 2**: PARA |
| spec-aprobada | skill `/implementar US-n` |
| implementada  | `npm run verificar -- US-n`. Si falla, vuelve a `/implementar` (cuenta como vuelta) |
| verificada    | agente `revisor` con las rutas del change, `docs/qa/us-n.json` y la rama. RECHAZADO → `/implementar`. Al segundo rechazo → `bloqueada`, PARA |
| revisada      | **PUERTA 3**: PARA y pide fusionar el PR |
| fusionada     | Siguiente historia. Si no queda ninguna: `npm run indices`, agente `auditor-seguridad`, épica `cerrada` |

## 4. Después de cada paso
Actualiza la fila en `estado.md` y sigue con el siguiente, salvo que haya una puerta o un error.

## Reglas
- Pasa rutas, nunca contenido.
- Nunca superes tú una puerta: el APROBADO de la puerta 1, `spec-aprobada` y el merge los hace una persona.
- Si el hook de presupuesto avisa antes de lanzar un subagente, PARA.
- Al parar, responde en 3 líneas: dónde estás, qué falta y qué tiene que hacer la persona.
