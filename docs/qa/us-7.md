VEREDICTO: APROBADO
Historia: US-7 · verificar: PASA · spec: 32e916f

> Segunda vuelta. La primera fue RECHAZADA: el préstamo ya FINALIZADO devolvía 404 sin que ningún ADR lo cubriera. El informe completo está en el commit 92e8ecd. El equipo lo resolvió con ADR-011 y CA20 (commit 32e916f, puerta 2 aprobada por hectorsaez en #59).

## Hallazgos
Ninguno.

## Revisado
- **Intención de la spec:**
  - **Hallazgo de la primera vuelta, resuelto:**
    - ADR-011 está en `docs/decisiones.md`, tras ADR-010. Amplía `NO_ENCONTRADO` a «no hay préstamo en curso con ese id» y dice expresamente que no es un código nuevo.
    - Cumple lo que ADR-009 exigía para los genéricos: un ADR nuevo, con contexto, decisión y límites.
    - Mantiene la regla de ADR-009 de que `NO_ES_TITULAR` (R7) va antes para quien no es titular, y la guarda para el titular.
    - CA20 está en la historia (`docs/historias/E2.md:282-285`, y en la tabla de trazabilidad de R10), en la spec (`specs/devolucion-vehiculos/spec.md:128-131`) y en el test (`apps/api/src/http/devolucion.test.ts:246-261`).
    - El test es sustantivo: devuelve el préstamo, deja B-001 `EN_USO` y vuelve a devolver en otra estación (ST-02). Comprueba 404, el `code`, que el préstamo no cambia (estado, destino, 40 min y excedido) y que el vehículo no se mueve.
    - `design.md:21` (Riesgos) y `proposal.md:34` y `:55` citan ADR-011 y CA20.
  - **Código:** la guarda está en `apps/api/src/application/devolucion.ts:43`. Solo se activa para el titular con préstamo no `EN_CURSO`. Va antes de R8–R9 y fuera de la transacción, y su comentario cita ADR-011. El 404 sale con el mensaje «No hay ningún préstamo en curso con ese id» (`apps/api/src/http/devolucion.ts:137`), que ya no dice que el préstamo no existe.
  - **Criterios CA1–CA15:** se cumplen en el código, no solo en los tests.
    - R7 → R8 → R9 se comprueban en el orden de la tabla (`apps/api/src/domain/devolucion.ts:17-22`).
    - R10 se aplica en una transacción (`application/devolucion.ts:67-77`).
    - R11 está en `domain/devolucion.ts:34-37` y R12 en `domain/devolucion.ts:29-31` (vía `esExcedido`).
    - CA15: `estacionId` sigue funcionando con el `refine` de CR1 C2 (`http/devolucion.ts:12-14`).
    - CA16–CA19 están en la spec del change y pasan. El JSON los lista como huérfanos porque no están en `docs/historias/`; no es un fallo.
- **Fusión con main:**
  - `apps/api/src/app.ts:38` monta `devolucionRouter(deps.db, deps.ahora)` dentro de `if (deps.ahora)`, junto a desbloqueo, bonos, incidencias y mantenimiento.
  - El diff de producción frente a `origin/main` solo toca `app.ts` (import y montaje) y los tres ficheros de devolución (`application/`, `domain/` y `http/`). No hay cambios en `package.json` ni en el lock.
  - `testsIntactosDesdeSpec`: `ok: true` sin ficheros modificados. Los 9 tests listados como heredados vienen de `origin/main`.
  - Las 4 puertas del JSON están en `true`. `apps/api` pasa 171/171, `apps/web` 1/1, y `npm audit` da 0 vulnerabilidades.
- **Casos límite:** sin cambios respecto a la primera vuelta, y confirmados en el código.
  - Los minutos se redondean hacia arriba con `minutosFacturables` (`tarifas.ts`).
  - `excedido` usa la duración real con `>` estricto: 4 h exactas dan `false` y 4 h 01 min dan `true`.
  - Batería: `max(0, batería − ⌊minutos/3⌋)` con los minutos ya redondeados. Una bici sigue en `null`.
  - R9 usa `ocupados >= capacidad`. No se comprueba el horario, así que devolver a las 22:05 da 200.
  - Sigue vigente la nota de la primera vuelta: el recuento de docks no filtra por estado. Hoy equivale a E1 R2 porque `EN_USO` siempre deja `estacion_id = NULL`. US-9 debe mantener ese invariante.
- **Pureza de domain/:** el Grep de `Date.now`, `new Date(`, `Math.random`, `process.`, `fs.`, `fetch(` y acceso a base de datos no da ningún hit en `domain/devolucion.ts`. La hora entra como `now: Date`. La única llamada a `new Date(prestamo.inicio)` (con argumento) está en `application/`, no en `domain/`.
- **409/422 y códigos:**
  - `NO_ES_TITULAR`, `ESTACION_NO_OPERATIVA` y `ESTACION_LLENA` responden 409 con los literales de E2.
  - `PETICION_INVALIDA` responde 422 y `NO_ENCONTRADO` responde 404 (ADR-009 y ADR-011).
  - El cuerpo siempre es `{ code, message }`. `codigosDesconocidos` está vacío.
  - ADR-011 pone el caso del préstamo ya finalizado en 404, no en 409. Es una decisión explícita del equipo, ya cubierta por un ADR, y por eso ya no es hallazgo.
- **ADR:**
  - ADR-004, ADR-005, ADR-007, ADR-009 y ADR-011 son coherentes con el diff.
  - ADR-005: la spec con CA20 la aprobó otra persona (hectorsaez, PR #59). El commit `48948d7` solo cambia el comentario de la guarda, sin lógica.
  - ADR-001 y ADR-002: no hay dependencias nuevas.
- **No verificable:** nada. No he vuelto a ejecutar tests, como pide revisor.md.
- **Observación fuera de este diff, arrastrada de la primera vuelta:** el change de US-12 deja la conexión del cobro al devolver a US-7 (`openspec/changes/us-12-cobrar-el-importe-al-devolver/design.md:17` y `:32`). US-7 la deja fuera de alcance (`proposal.md:25`), así que hoy esa integración no tiene dueño. No impide aprobar US-7, pero la puerta humana debe asignarla.
