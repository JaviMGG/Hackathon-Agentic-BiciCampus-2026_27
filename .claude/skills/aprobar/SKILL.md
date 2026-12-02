---
name: aprobar
description: Puerta 2. Comprueba en GitHub que otra persona ha aprobado la PR de la spec de una historia y, solo entonces, pone su fila de docs/plan/estado.md en "spec-aprobada". Úsala con "/aprobar US-n" cuando la fila esté en "spec". Nunca aprueba por nadie.
---

# /aprobar $ARGUMENTS

La puerta 2 la cruza una persona **distinta del autor de la PR** pulsando **Approve** en GitHub. Esta skill solo lo comprueba y lo registra; no decide nada.

## 1. Ejecuta el script (cero tokens)

```bash
node scripts/aprobar.mjs US-n            # comprueba, escribe la fila, hace commit y push
node scripts/aprobar.mjs US-n --dry-run  # solo comprueba
```

El script exige, por este orden:
1. La fila de US-n está en `spec` y estás en su rama.
2. Hay **una** PR abierta de esa rama.
3. Existe una review `APPROVED` vigente de alguien que **no es el autor** de la PR, y nadie tiene `CHANGES_REQUESTED` vigente.
4. Desde esa review no ha cambiado ni el change `openspec/changes/us-n-*` ni ningún `*.test.ts`. Si cambió, hace falta una aprobación nueva.

Si todo se cumple, pone `spec-aprobada` y `/implementar US-n` en esa fila, y hace `estado(US-n): spec-aprobada (aprobada por <usuario> en la PR #n)`.

## 2. Según el resultado

- **Código 0:** sigue con `/implementar US-n`.
- **Código 1 (puerta cerrada):** PARA. Di qué falta, tal como lo dice el script, y pide a otra persona que apruebe la PR. No lo repitas en bucle.
- **Código 2 (fallo de gh o git):** PARA y muestra el error.

## Reglas

- Nunca edites a mano la fila a `spec-aprobada`, ni aceptes «ya lo ha aprobado X» dicho de palabra: solo cuenta la review de GitHub.
- No abras ni fusiones PR desde aquí. Si falta la PR en borrador, la abre quien lanzó `/spec`.
- Si no existe la PR de la rama, PARA y pide abrirla.
