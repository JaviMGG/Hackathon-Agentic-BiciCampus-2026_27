# Tasks

Historia [US-4] · issue #18 · E2 R1–R6 · CR1 C4.

## 1. Tests en rojo (un test por criterio)

- [ ] 1.1 [US-4] Tests de dominio en `apps/api/src/domain/reserva-vehiculo.test.ts` para CA1–CA11 y CA13–CA16: reglas puras de `validarReserva` con `now` fijo (horario y límite de 22:00, orden R1 > R2, disponibilidad, `FUERA_DE_ESTACION`, reserva propia, bloqueo, préstamo activo y batería). Van en un fichero propio para no romper los tests de E2 R6 de `reserva.test.ts`. CA17–CA19 dependen de la aplicación (de quién es la reserva, usuario y vehículo inexistentes) y solo se prueban por HTTP.
- [ ] 1.2 [US-4] Tests de endpoint en `apps/api/src/http/reservas.test.ts` con Supertest para CA1–CA19. Cada test parte de `abrirBaseDeDatos()` + `sembrarE1` + `sembrarE2`, usa `createApp({ db, ahora })` y envía `{ usuarioId }`. CA6 y CA7 bloquean a u3 con los excesos del 2-nov y el 20-nov y fijan el reloj el 25-nov. Comprueban el código HTTP, el cuerpo y el estado del vehículo y de las reservas tras la petición.
- [ ] 1.3 [US-4] Comprobar que todos fallan por falta de implementación (`npx vitest run` desde `apps/api`): 404 sin cuerpo en el endpoint (la ruta no existe) y `validarReserva is not a function` en el dominio, nunca un error de SQLite al preparar los datos.

## 2. Dominio (reglas puras)

- [ ] 2.1 [US-4] `validarReserva({ vehiculo, bloqueado, prestamoActivo, now })` en `domain/reserva.ts`: devuelve el primer código que falla en el orden de E2 R1 → R5, o `null`. Sin `Date.now()`.
- [ ] 2.2 [US-4] R1 con `dentroDeHorario(now)` de `domain/desbloqueo.ts` (`Europe/Madrid`, de 07:00 a 22:00, ambas incluidas).
- [ ] 2.3 [US-4] R2: solo `DISPONIBLE`. `FUERA_DE_ESTACION` (CR1 C4), `AVERIADO`, `RESERVADO` (también por el mismo usuario, CA16) y `EN_USO` dan `VEHICULO_NO_DISPONIBLE`.
- [ ] 2.4 [US-4] Batería: un patinete necesita ≥ 20 %; en una bici no se mira (E2 R5).

## 3. Infraestructura

- [ ] 3.1 [US-4] Sin cambios de esquema: `usuario`, `prestamo` y `reserva` ya existen en `infra/db.ts` (US-6). Comprobar que `reserva` guarda `creada_en` y `expira_en` en ISO 8601 UTC (design.md, decisión 4).

## 4. Aplicación

- [ ] 4.1 [US-4] `application/reservas.ts`: `reservarVehiculo(db, vehiculoId, usuarioId, now)` dentro de `db.transaction`. Usuario inexistente → 422 `PETICION_INVALIDA` (CA19); vehículo inexistente → 404 `NO_ENCONTRADO` (CA18, ADR-009).
- [ ] 4.2 [US-4] R3: excesos = `fin` de los préstamos del usuario con `excedido = 1`; `bloqueado = bloqueoActivo(excesos, now) !== null` (design.md, decisión 8). No se inyecta.
- [ ] 4.3 [US-4] R4: `prestamoActivo` = préstamo `EN_CURSO` o reserva `ACTIVA` con `expira_en > now` (design.md, decisión 9).
- [ ] 4.4 [US-4] Si no falla ninguna regla: insertar la reserva `ACTIVA` con `expira_en = expiraReserva(now)` (E2 R6) y pasar el vehículo a `RESERVADO` sin tocar `estacion_id`.

## 5. HTTP

- [ ] 5.1 [US-4] `http/reservas.ts`: `POST /vehiculos/:id/reservar` con cuerpo `{ usuarioId }` validado con zod (design.md, decisión 3). La hora llega por `AppDeps.ahora: () => Date` (ADR-007): el router recibe `(db, ahora)` y llama a `ahora()` una vez por petición. Los tests la fijan con `createApp({ db, ahora })`.
- [ ] 5.2 [US-4] Montar el router en `createApp` (`app.ts`), bajo `/api` y dentro de `if (deps.ahora)`, junto a `desbloqueoRouter`.
- [ ] 5.3 [US-4] Respuesta 201 con la reserva `{ id, vehiculoId, usuarioId, creadaEn, expiraEn, estado: "ACTIVA" }` (design.md, decisión 7) y errores `{ code, message }` con `enviarError` (ADR-004, ADR-009).

## 6. Verificación

- [ ] 6.1 [US-4] `npx vitest run` desde `apps/api`: los tests de CA1–CA19 pasan.
- [ ] 6.2 [US-4] `npm test` y `npm run build` en la raíz pasan.
- [ ] 6.3 [US-4] `npm run verificar -- US-4` genera `docs/qa/us-4.json` con CA1–CA13 cubiertos y los tests de CA14–CA19 en verde como huérfanos (criterios refinados del issue, ADR-010).
