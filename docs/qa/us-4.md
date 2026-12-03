VEREDICTO: APROBADO
Historia: US-4 · verificar: PASA · spec: fced7c3

## Hallazgos
Ninguno.

## Revisado
- **Intención de la spec:** las cuatro puertas del JSON son `true`, con 265/265 tests de `apps/api` y 1/1 de `apps/web`, y `npm audit` en 0. Los CA1–CA13 están cubiertos por tests de dominio y de endpoint (CA12 solo por endpoint, como prevé el change). Los CA14–CA19 aparecen como huérfanos en verde, tal como dice `proposal.md` (refinados en el issue, ADR-010).
  - `domain/reserva.ts:31-38` (`validarReserva`) aplica R1 → R5 en el orden de la tabla de E2. R2 acepta solo `DISPONIBLE`, así que `AVERIADO`, `RESERVADO` (también el propio, CA16), `EN_USO` y `FUERA_DE_ESTACION` (CA13) dan `VEHICULO_NO_DISPONIBLE`.
  - `application/reservas.ts:53-67` crea la reserva con `expiraEn = expiraReserva(now)` (10 min) y pone el vehículo en `RESERVADO` sin tocar `estacion_id`. Todo ocurre dentro de `db.transaction`, y el 201 devuelve `{ id, vehiculoId, usuarioId, creadaEn, expiraEn, estado: "ACTIVA" }`.
  - R3 usa `bloqueoDeUsuario` (E3 R5) sobre los préstamos excedidos y `FINALIZADO`. R4 cuenta un préstamo `EN_CURSO` o una reserva `ACTIVA` con `expira_en > now` (`application/reservas.ts:39-48`).
  - Los tests de `http/reservas.test.ts` comprueban estado HTTP, `code`, estado del vehículo y filas de `reserva`, no solo que no falle. CA12 comprueba `creadaEn` y `expiraEn` con valores exactos. No encontré aserciones triviales.
- **Casos límite:**
  - 07:00 y 22:00 se aceptan, 06:59 y 22:01 se rechazan. `dentroDeHorario` (`domain/desbloqueo.ts:42-45`) usa `s >= 7*3600 && s <= 22*3600` en `Europe/Madrid`.
  - Batería de 20 % se acepta y de 19 % se rechaza (`reserva.ts:36`, `< BATERIA_MINIMA`). La bici con `bateria null` no se ve afectada por R5.
  - R1 va antes que R2 (CA15) y R2 antes que R3 (CA6). R2 va antes que R4 (CA16).
  - Las fechas se guardan en ISO UTC, así que la comparación de texto de `expira_en > now` es válida.
- **Pureza de `domain/`:**
  - El Grep de `Date.now`, `new Date()` sin argumentos, `Math.random`, `process.`, `fs.`, `fetch(` y acceso a BD en `domain/` (sin tests) solo devuelve dos comentarios que dicen "nada de Date.now()". `reserva.ts` solo usa `new Date(creadaEn.getTime() + …)`, con argumento.
  - `now: Date` entra por parámetro. El reloj lo obtiene `http/reservas.ts:38` con `ahora()`, una vez por petición, y el router se monta solo `if (deps.ahora)` (`app.ts:42-44`).
- **409/422 y códigos:**
  - `http/errores.ts` fija `FUERA_DE_SERVICIO` en 422. `VEHICULO_NO_DISPONIBLE`, `USUARIO_BLOQUEADO`, `PRESTAMO_ACTIVO` y `BATERIA_INSUFICIENTE` van en 409, como la tabla de ADR-004.
  - `PETICION_INVALIDA` (cuerpo sin `usuarioId`, o usuario inexistente) da 422 y `NO_ENCONTRADO` (vehículo inexistente) da 404, según ADR-009. El cuerpo es siempre `{ code, message }` vía `enviarError`.
  - El JSON de verificar tiene `codigosDesconocidos: []`.
- **ADR:**
  - El diff desde `specSha` contiene muchos ficheros de otras historias, porque se trajo `main`. Los de US-4 (`reserva.ts`, `application/reservas.ts`, `http/reservas.ts`, el montaje en `app.ts`) no contradicen ADR-004, 007, 009 ni 010.
  - ADR-005: `testsIntactosDesdeSpec.ok = true` y `modificados = []`.
  - No hay decisión nueva de US-4 que deba reflejarse en `docs/decisiones.md`. El cambio de ese fichero en el diff es el ADR-011 y la tabla de CR1, ambos de otras historias.
- **No verificable:**
  - Si 22:00 inclusive es lo correcto en la épica: `proposal.md` lo deja como riesgo abierto, y el código y los tests siguen el CA14 refinado y la convención de US-6.
  - No ejecuté de nuevo los tests ni `npm audit`, como indica el procedimiento.
