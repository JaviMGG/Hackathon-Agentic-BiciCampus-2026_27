---
name: implementar
description: Implementa una historia cuya spec ya está aprobada hasta que sus tests pasan en verde, sin tocar los tests. Úsala con "/implementar US-n" cuando su fila en docs/plan/estado.md esté en "spec-aprobada". Máximo 3 vueltas de corrección.
---

# /implementar $ARGUMENTS

Trabajas en la sesión principal, con contexto pequeño. Lee solo lo que se indica aquí.

## 0. Comprobaciones (si alguna falla, PARA y explica por qué)

1. Lee `docs/plan/estado.md`. Busca la fila de $ARGUMENTS. Si su estado no es `spec-aprobada`, PARA. La aprobación de la spec es una puerta humana: no la des por hecha.
2. Lee `.claude/memory/INDEX.md` y abre solo las entradas que necesites.
3. `grep "$ARGUMENTS" docs/indice-reglas.md`: qué reglas cubre, su spec, sus tests y su código. No recorras la épica entera.
4. Abre solo esos ficheros: la spec de `openspec/changes/us-<n>-<slug>/`, los tests que indica la fila y las reglas citadas en `docs/epicas/<épica>.md`.
5. Estás en la rama de la fila (`us-<n>-<slug>`). Si no, PARA.

Las reglas de negocio ya están resumidas en la skill `reglas-dominio`: úsala para dinero, hora, zona horaria, redondeo, orden de errores y códigos HTTP.

## 1. Implementación

Orden fijo: dominio → caso de uso → ruta → web (solo si la historia lo pide).

- Reglas puras en `apps/api/src/domain/`, con `now: Date` como parámetro. Nunca `Date.now()` (ADR-007).
- Casos de uso en `apps/api/src/application/`: leen estado, llaman al dominio y guardan.
- Rutas y validación zod en `apps/api/src/http/`. Errores como `{ code, message }` con el código literal de la épica.
- Cada estado HTTP se toma del mapa de códigos de ADR-004 (`docs/decisiones.md`). No escribas un número a mano en la ruta. Si el código no está en la tabla, PARA.
- **No modifiques ningún fichero de test ni la spec.** Si un test parece incorrecto, PARA (ver paso 3).

## 2. Verificación

Solo los tests de la historia, nunca la suite completa (el CI la ejecuta entera):

```bash
cd apps/api && npx vitest run <fichero(s) de test de la historia>
```

Si la historia toca la web, lo mismo desde `apps/web`.

## 3. Vueltas de corrección

- Rojo: corrige la implementación y vuelve a ejecutar. **Máximo 3 vueltas.** Si a la tercera siguen fallando, PARA y resume qué falla y por qué.
- Si crees que **la spec está mal** (contradice una regla de la épica, o un test exige algo que la épica no dice), NO la cambies y NO cambies el test. PARA con una línea que empiece por:

  `SPEC-DESVIADA: <qué dice la spec, qué dice la épica, qué test afecta>`

  La corrección de la spec la decide una persona.

## 4. Commit y estado

1. Commits en la rama de la historia con el prefijo `[US-n]`, uno por paso lógico (dominio, caso de uso, ruta). Ejemplo: `[US-7] dominio: caducidad de reserva`.
2. En `docs/plan/estado.md`, en la fila de $ARGUMENTS: estado `implementada` y siguiente paso `npm run verificar -- US-n`. Commit `estado([US-n]): implementada`. Son los nombres de estado que espera `/ciclo`.
3. No abras otra PR ni fusiones: la PR ya existe desde `/spec` y la fusiona una persona (puerta 3).

## 5. Respuesta final (breve)

- Tests ejecutados y resultado (rojo → verde, o el fallo que queda).
- Número de vueltas usadas.
- Ficheros tocados, separados entre implementación y tests. Los tests no deben aparecer en la lista de cambios.
- Si hay `SPEC-DESVIADA`, la línea completa.
