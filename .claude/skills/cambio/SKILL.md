---
name: cambio
description: Absorbe un Change Request (CRn) ya descargado y con informe de impacto: crea el change de OpenSpec con deltas, reabre historias en docs/plan/estado.md, registra el cambio y deja los tests en rojo. Úsala cuando Marcos entregue un CR aprobado.
---
Absorbe el cambio de requisitos $ARGUMENTS (CR1, CR2…) con Spec-Driven Development. Si no hay argumento, pídelo.

1. **Lectura acotada.** Lee solo `docs/epicas/$ARGUMENTS.md` y `docs/plan/impacto-$ARGUMENTS.md`, y después solo las specs y tests que este último liste. Si falta el informe de impacto → PARA y pide `npm run impacto -- $ARGUMENTS`. Pide a Marcos la hora de descarga del CR si no consta. No edites nunca `docs/epicas/`.
2. **Change de OpenSpec.** Slug `cr-n-<tema>`. Usa la skill `openspec-propose` (no existe un comando `/opsx:propose`) con deltas en `openspec/changes/<slug>/specs/`: MODIFIED (requisito completo con valores nuevos), ADDED, REMOVED. Cada requisito con `#### Scenario:` basado en los ejemplos del CR. Ejecuta `openspec validate <slug>`. Antes de escribir un MODIFIED, comprueba que la spec existe en `openspec/specs/`: si no existe, PARA y avisa (`openspec validate` lo acepta, pero el archivado lo rechazaría; solo se admiten ADDED para specs nuevas).
3. **Estado.** En `docs/plan/estado.md`: historias afectadas → `aprobada` (vuelven a entrar por `/spec`); historias nuevas → `aprobada` en la misma fila de estado, con la nota «nueva por CRn». Añade además una línea al registro `docs/plan/cambios-log.md` con columnas fijas:
   `| CR | hora descarga | hora entrada (TZ=Europe/Madrid date +%H:%M) | change | historias | ficheros |`
4. **Tests en rojo.** Actualiza/añade tests con el formato `[US-n] CAk …`, citando la regla. Ejecuta solo los tests afectados (`npx vitest run <ficheros>`): deben FALLAR. Commit `spec(US-n): CRn <resumen>` por historia afectada.
5. **PARA.** No toques `apps/api` ni `apps/web`. Indica: "Puerta 2: aprobar el change antes de /implementar".
