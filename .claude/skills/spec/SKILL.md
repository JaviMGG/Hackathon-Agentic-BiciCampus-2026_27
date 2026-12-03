---
name: spec
description: Refina los criterios del issue y crea el change de OpenSpec y los tests en rojo de una historia publicada. Úsala con "/spec US-n" cuando su fila en docs/plan/estado.md esté en "aprobada" (= publicada, ADR-010). No escribe código de producción.
---

# /spec $ARGUMENTS

## 0. Comprobaciones (si alguna falla, PARA y explica por qué)
1. Lee `docs/plan/estado.md`. Busca la fila de $ARGUMENTS. Si su estado no es `aprobada`, PARA.
   `aprobada` solo significa "publicada como issue": ya no hace falta aprobación previa de una persona (ADR-010).
2. Lee `.claude/memory/INDEX.md` y abre solo las entradas que necesites.
3. `gh issue view <número de la columna Issue>`: historia, criterios CA1…CAk y reglas que cubre.
4. De `docs/epicas/<épica>.md` lee solo las reglas que cita el issue.
5. Crea la rama de la fila: `git switch -c <rama>` (desde main actualizado).

## 0b. Refinado de criterios (sustituye a la antigua puerta 1, ADR-010)
1. Revisa cada criterio CAk del issue frente a las reglas de `docs/epicas/<épica>.md`.
   Si la historia aparece en `docs/historias/CR1.md` o `docs/historias/CR2.md`, revisa también `docs/epicas/CR1.md` / `docs/epicas/CR2.md`.
2. Un criterio se corrige si es ambiguo, no se puede probar o le falta una regla de la épica.
3. Corrige el issue: escribe el cuerpo nuevo en un fichero temporal y `gh issue edit <n> --body-file <fichero>`, citando la regla (p. ej. `R3`) junto a cada criterio cambiado. Apunta qué cambiaste y por qué.
4. Vuelve a leer el issue y repite. Máximo 2 vueltas. Si sigue sin estar claro, PARA y explica qué criterio y qué regla fallan.
5. El change y los tests se escriben sobre los criterios ya refinados.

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

## 3b. Subir la rama y abrir la PR de la puerta 2
1. `git push -u origin <rama>`
2. Comprueba si ya hay una PR de esa rama: `gh pr list --head <rama> --state open --json number`. Si existe, NO crees otra: indica su número.
3. Si no existe: `gh pr create --base main --title "[US-n] <título del issue> · PUERTA 2 (spec)" --body "Refs #<issue>. Approve, NO fusionar."`

## 4. Respuesta final (breve)
- Ruta del change y resultado de `validate`.
- Tabla CA → fichero:línea del test.
- Criterios refinados: lista CAk → qué cambió y por qué (regla citada). Si no cambió ninguno, dilo.
- "PUERTA 2: revisa la spec, los tests y los criterios refinados del issue. Si están bien, cambia el estado a spec-aprobada."
