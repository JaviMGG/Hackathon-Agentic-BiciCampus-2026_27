# Seguimiento de las auditorías de seguridad E2–E4

Estado de cada hallazgo de `docs/qa/seguridad-E2.md`, `seguridad-E3.md` y `seguridad-E4.md` (PR #109). Se resuelven en la rama `fix-auditorias`. Los commits son de esa rama; los ADR están en `docs/decisiones.md`.

| Épica | Nº | Severidad | Hallazgo | Resolución | Estado |
|---|---|---|---|---|---|
| E2 | 1 | medio | `:id` de `POST /vehiculos/:id/recoger` sin zod | `327099e`: `:id` validado con zod; un id imposible llega como `null` y da `ROL_NO_AUTORIZADO` a quien no es OPERARIO y 404 al OPERARIO. Test: `http/recoger-id.test.ts` | Resuelto |
| E2 | 2 | bajo | `estacionId as string` en `http/devolucion.ts` | `f45aaf2`: el cuerpo es una unión de zod (estación o zona) y el tipo se estrecha sin aserción. Test: `http/devolucion-auditoria.test.ts` | Resuelto |
| E2 | 3 | bajo | Lecturas de la devolución fuera de la transacción y `UPDATE prestamo` sin `estado = 'EN_CURSO'` | `f45aaf2`: lectura, validación y escritura en un único `db.transaction`; `UPDATE … AND estado = 'EN_CURSO'` y `NO_ENCONTRADO` si no cambia ninguna fila (ADR-011). Test: `http/devolucion-auditoria.test.ts` | Resuelto |
| E2 | 4 | bajo | 413/415 de body-parser acaban en 500 (heredado de E1) | `0e6c81f`: `entity.too.large`, `encoding.unsupported` y `charset.unsupported` → 422 `PETICION_INVALIDA`, sin `console.error`. Test: `app-cuerpo.test.ts` | Resuelto |
| E3 | 1 | medio | Bono sin horizonte (`desde` = `9999-12-31` llega al año 10000) | `dbd6d90` y **ADR-013**: `desde` como máximo hoy + 60 días (Europe/Madrid); si no, `FECHA_NO_PERMITIDA`. Tests: `domain/bonos-horizonte.test.ts` y `http/bonos-cuenta-validacion.test.ts` | Resuelto |
| E3 | 2 | medio | `Bash(git diff*)` en `.claude/settings.json` permite `--output` y `--no-index` | Sin cambios: `.claude/settings.json` está protegido y no lo puede tocar un agente | **Pendiente de decisión humana** |
| E3 | 3 | bajo | R8 (`NO_ES_TITULAR`) se comprueba después de R6 y R7 en bonos | `64b7f9c`: no se cambia el orden (lo fija `[US-14] CA6`); **ADR-004** documenta la excepción y el riesgo asumido mientras no haya login | Riesgo asumido |
| E3 | 4 | bajo | `:id` de bonos y cuenta validado con `RegExp.test` | `dbd6d90`: `params` validados con zod. Test: `http/bonos-cuenta-validacion.test.ts` | Resuelto |
| E3 | 5 | bajo | `estacionId as string` en la ruta que cobra | Mismo arreglo que E2 #2 (`f45aaf2`) | Resuelto |
| E3 | 6 | bajo | Sin tests de las ramas de validación de bonos y cuenta | `dbd6d90`: `http/bonos-cuenta-validacion.test.ts` (tipo fuera del enum, `2026-02-30`, `usuarioId` ausente, mal formado o inexistente → 422; `:id` imposible → 404) | Resuelto |
| E3 | — | bajo | 413/415 → 500 (heredado de E1, citado en «Revisado») | Mismo arreglo que E2 #4 (`0e6c81f`) | Resuelto |
| E4 | 1 | medio | `GET /tareas` no comprueba usuario ni rol | `f3bd741` y **ADR-014**: usuario inexistente → 422 `PETICION_INVALIDA`; rol distinto de OPERARIO → 409 `ROL_NO_AUTORIZADO`. Test: `http/tareas-seguridad.test.ts` | Resuelto |
| E4 | 2 | bajo | `POST /rebalanceo` sin identificación | Sin cambios de código; **ADR-015**: proceso del sistema sin control de rol, riesgo asumido (`127.0.0.1`, sin login en E0) | Riesgo asumido |
| E4 | 3 | bajo | `POST /mantenimiento/ejecutar` sin identificación | Igual que E4 #2: **ADR-015** | Riesgo asumido |
| E4 | 4 | bajo | `vehiculoIds` sin tope de longitud | `f3bd741`: `.max(16)`; si se supera, 422 `PETICION_INVALIDA`. Test: `http/tareas-seguridad.test.ts` | Resuelto |
| E4 | 5 | bajo | 413/415 de body-parser acaban en 500 | Mismo arreglo que E2 #4 (`0e6c81f`) | Resuelto |

## Pendiente de decisión humana

- **E3 #2 · `Bash(git diff*)`.** Un agente no puede editar `.claude/settings.json` (está protegido). Opciones para quien lo decida: limitar el patrón a los usos que necesitan `revisor` y `auditor-seguridad` (p. ej. `Bash(git diff main...HEAD*)`), o añadir al bloque `deny` reglas explícitas para `Bash(git diff*--output*)` y `Bash(git diff*--no-index*)`. Afecta también a `.claude/agents/revisor.md` y `.claude/agents/auditor-seguridad.md`, que llevan `Bash(git diff *)`.
