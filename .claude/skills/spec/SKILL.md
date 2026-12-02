---
name: spec
description: Crea el change de OpenSpec y los tests en rojo de una historia ya aprobada. Úsala con "/spec US-n" cuando su fila en docs/plan/estado.md esté en "aprobada". No escribe código de producción.
---

# /spec $ARGUMENTS

## 0. Comprobaciones (si alguna falla, PARA y explica por qué)
1. Lee `docs/plan/estado.md`. Busca la fila de $ARGUMENTS. Si su estado no es `aprobada`, PARA.
2. Lee `.claude/memory/INDEX.md` y abre solo las entradas que necesites.
3. `gh issue view <número de la columna Issue>`: historia, criterios CA1…CAk y reglas que cubre.
4. De `docs/epicas/<épica>.md` lee solo las reglas que cita el issue.
5. Crea la rama de la fila: `git switch -c <rama>` (desde main actualizado).

## 1. Change de OpenSpec
- Usa la skill `openspec-propose` con el nombre `us-<n>-<slug>`.
- Un requisito por regla de la épica y un escenario por criterio, con el mismo texto Gherkin del issue.
- Usa los códigos de error literales de la épica (p. ej. `BATERIA_INSUFICIENTE`).
- Ejecuta `openspec validate us-<n>-<slug>`. Si falla, corrige; máximo 2 intentos. Si sigue fallando, PARA.

## 2. Tests en rojo
- Un test por criterio: `it('[US-n] CAk <resumen>', …)`.
- Reglas puras → `apps/api/src/domain/<tema>.test.ts`.
- Endpoints → `apps/api/src/http/<tema>.test.ts` con Supertest.
- Hora fija inyectada (`now: Date`, ADR-007). Nunca `Date.now()`.
- Importa funciones y rutas aunque aún no existan: deben fallar.
- PROHIBIDO escribir código que no sea `*.test.ts` o el change.
- Desde `apps/api` ejecuta `npx vitest run <ficheros>`. Todos tienen que FALLAR porque falta la implementación, no por un error dentro del propio test.

## 3. Commit y estado
1. `git add openspec/changes/us-<n>-<slug> <ficheros de test>`
2. `git commit -m "spec(US-n): <título del issue>"`
3. En `estado.md`, en la fila de $ARGUMENTS: Estado `spec` · Siguiente paso `puerta 2: revisar spec`. Commit `estado(US-n): spec`.

## 4. Respuesta final (breve)
- Ruta del change y resultado de `validate`.
- Tabla CA → fichero:línea del test.
- "PUERTA 2: revisa la spec y los tests. Si están bien, cambia el estado a spec-aprobada."
