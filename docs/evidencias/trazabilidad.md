# Trazabilidad

Cadena: épica → historia → issue → PR de spec → PR de implementación → informe de QA. Estados de `docs/plan/estado.md` de `main` y PRs de `gh pr list --state all`, a 2026-12-02. «—» = no existe todavía.

| Épica | Historia | Issue | PR de spec | PR de implementación | `docs/qa` | Estado en `main` |
|---|---|---|---|---|---|---|
| E1 | US-1 Consultar estaciones | #9 | — (no hubo PR de spec separado) | #30 | `us-1.md` APROBADO | fusionada |
| E1 | US-2 Ficha de estación | #10 | #52 (404 `NO_ENCONTRADO`, ADR-009) | #34 (ficha), #55 (corrección del 404) | `us-2.md` APROBADO | revisada |
| E1 | US-3 Buscar vehículos | #11 | — | #38 | `us-3.md` APROBADO | revisada |
| E2 | US-4 Reservar | #18 | — | — | — | aprobada |
| E2 | US-5 Desbloquear reservado | #19 | #61 | — | — | aprobada |
| E2 | US-6 Desbloquear disponible | #20 | #58 | — | — | aprobada |
| E2 | US-7 Devolver | #21 | #59 | — | — | aprobada |
| E2 | US-8 Caducar reservas | #22 | #60 | — | — | aprobada |
| CR1 | US-9 Devolver patinete en zona libre | #25 | #64 | — | — | aprobada |
| CR1 | US-10 Crear zonas | #26 | #62 | — | — | aprobada |
| CR1 | US-11 Recoger fuera de estación | #27 | #63 | — | — | aprobada |
| CR1 | cambio sobre US-12 y US-7 | #40, #21 | #65 (change `cr-1-zonas-devolucion-libre`), #59 | — | — | — |
| E3 | US-12 Cobrar al devolver | #40 | #48 | — | `us-12.md` (informe, sin PR de implementación) | revisada |
| E3 | US-13 Recargo por exceso | #41 | — | — | — | aprobada |
| E3 | US-14 Contratar bono | #42 | — | — | — | aprobada |
| E3 | US-15 Mi cuenta | #43 | — | — | — | aprobada |
| E3 | US-16 Bloqueo tras dos excesos | #44 | — | — | — | aprobada |
| E4 | US-17 a US-22 | #66 a #71 | — | — | — | publicadas en #72 (abierta) |

## Notas

- Las PRs #58 a #65 y #72 están abiertas. Su estado `spec` está en sus ramas; `main` sigue en `aprobada`.
- Auditoría de seguridad de E1: `docs/qa/seguridad-E1.md`, en la PR #57 (abierta, `fix/e1-manejador-errores`), junto con el arreglo de los hallazgos.
- Ejemplo completo en `docs/qa/us-3.md`: spec `openspec/changes/us-3-buscar-vehiculos/`, tests `[US-3] CA1…CA12`, `verificar` PASA y revisor APROBADO.
- Los ids de regla de cada test están en `docs/indice-reglas.md` (generado por `scripts/indices.mjs`).
