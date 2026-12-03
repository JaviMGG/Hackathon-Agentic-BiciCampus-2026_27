VEREDICTO: APROBADO
Historia: US-5 · verificar: PASA · spec: e09ccc7

## Hallazgos
Ninguno.

## Revisado
- **Intención de la spec:** Leí `docs/qa/us-5.json`, el change `openspec/changes/us-5-desbloquear-vehiculo-reservado/` (proposal, design, tasks y el delta `specs/desbloqueo-reservado/spec.md`) y la historia US-5 en `docs/historias/E2.md`, con la épica E2. Las cuatro puertas del JSON son `true`. Los 296 tests de la API y el único test de web pasan, y `npm audit` da 0.
  - CA1: `apps/api/src/application/desbloqueo.ts:102-111` consume la reserva (`CONSUMIDA`), crea el préstamo `EN_CURSO` con `estacion_origen_id` y pasa el vehículo a `EN_USO`, todo dentro de una transacción (línea 59). El test comprueba estado del vehículo, estado de la reserva y fila del préstamo con `toEqual`.
  - CA2: la reserva de 9 minutos se acepta; la comprueba `domain/reserva.ts:46-47` (`now >= expiraEn`).
  - CA3 y CA9: el rechazo por `RESERVA_CADUCADA` vale tanto si la reserva está `CADUCADA` como si sigue `ACTIVA` (`domain/desbloqueo.ts:80`), y no escribe nada (la línea 90 de `application/desbloqueo.ts` sale antes de cualquier escritura).
  - CA4: R1 se evalúa primero (`domain/desbloqueo.ts:74`).
  - CA5: `VEHICULO_NO_DISPONIBLE` (línea 76) cuando el vehículo está `RESERVADO` por otro usuario.
  - CA6, CA7 y CA8: R3, R4 y R5 en las líneas 77-79.
  - CA7: la consulta de R4 excluye la reserva que se desbloquea (`vehiculo_id <> ?`, `application/desbloqueo.ts:80`).
  - CA12: `reservaPropia` (`application/desbloqueo.ts:38-55`) devuelve `null` si la última reserva no es del usuario o si ya hubo un préstamo posterior, así que un tercero se rige por las reglas de US-6.
  - Los tests comprueban estatus, `code` y, donde importa, el estado resultante del vehículo o de la reserva. No hay aserciones triviales tipo `toBeDefined`.
- **Casos límite:**
  - Los 10 minutos exactos están cubiertos (CA10 devuelve `RESERVA_CADUCADA`; CA2 a 9 minutos acepta).
  - Con batería 19 %, R5 gana a R6 (CA11), así que se respeta el orden de la tabla R1…R6.
  - R1 es inclusivo en 07:00 y 22:00:00, con hora de Madrid y comparación en segundos, sin coma flotante.
  - El aviso `RESERVA_CADUCADA` para el titular dura hasta que otro préstamo o reserva use el vehículo (supuesto de `design.md` y de la propuesta).
  - No hay importes ni redondeos en esta historia.
- **Pureza de `domain/`:** Grep de `Date.now`, `new Date(`, `Math.random`, `process.`, `fs.`, `fetch(`, `better-sqlite` e `infra/` en `apps/api/src/domain/` (sin tests). Solo hay dos coincidencias, ambas en comentarios que dicen "nada de Date.now()" (`bonos.ts:1`, `reserva.ts:1`). `validarDesbloqueo` recibe `now: Date` por parámetro. El aleatorio de `BC-XXXX` (`randomInt`) vive en `application/`, no en `domain/`. El import circular `domain/desbloqueo.ts` ↔ `domain/reserva.ts` está justificado en un comentario (`desbloqueo.ts:3`) y solo se usa dentro de funciones.
- **409/422 y códigos:** `http/errores.ts` mapea `FUERA_DE_SERVICIO` a 422 y `VEHICULO_NO_DISPONIBLE`, `USUARIO_BLOQUEADO`, `PRESTAMO_ACTIVO`, `BATERIA_INSUFICIENTE` y `RESERVA_CADUCADA` a 409. Coincide con la tabla de ADR-004 (`docs/decisiones.md:67` para `RESERVA_CADUCADA`). `enviarError` devuelve `{ code, message }` y no hay estatus escritos a mano en las rutas. `codigosDesconocidos` está vacío en el JSON.
- **ADR:** El diff no contradice ADR-004, ADR-005 ni ADR-007. Las capas son http → application → domain → infra, la hora llega inyectada con `createApp({ db, ahora })`, y los tests de spec no se han modificado (`modificados: []`). No se introduce ningún código ni decisión nueva que exija tocar `docs/decisiones.md`.
- **Notas no bloqueantes:**
  - CA9–CA12 existen en la spec del change y en los tests, pero no en `docs/historias/E2.md`, que solo llega a CA8. El JSON los lista como `testsHuerfanos`, igual que en US-4 y US-6.
  - `tasks.md` tiene todas las casillas sin marcar, y la tarea 1.1 cita CA1–CA12 mientras la historia llega a CA8.
  - R1 admite las 22:00:00 exactas; la épica aún lo tiene como pendiente de confirmar, y es comportamiento heredado de US-4 y US-6.
- **No verificable:** Nada. Como pide el procedimiento, no volví a ejecutar tests ni `npm audit`. El diff contra `specSha` incluye ramas fusionadas de otras historias. Revisé solo los ficheros de US-5 (`domain/desbloqueo.ts`, `application/desbloqueo.ts`, `http/desbloqueo.ts`, `http/errores.ts`, `domain/reserva.ts` y `desbloqueo-reserva.test.ts`).
