# Tasks

Historia [US-4] · issue #18 · E2 R1–R6.

## 1. Tests en rojo (un test por criterio)

- [ ] 1.1 [US-4] Tests de dominio en `apps/api/src/domain/reserva-vehiculo.test.ts` para CA1–CA11: reglas puras de `validarReserva` con `now` fijo (horario, disponibilidad, bloqueo, préstamo activo, batería). Va en fichero propio para no romper los tests de E2 R6 de `reserva.test.ts`.
- [ ] 1.2 [US-4] Tests de endpoint en `apps/api/src/http/reservas.test.ts` con Supertest para CA1–CA12: código HTTP, cuerpo `{ code, message }` y estado del vehículo tras la petición.
- [ ] 1.3 [US-4] Comprobar que todos fallan por falta de implementación (`npx vitest run` desde `apps/api`), no por errores dentro del propio test.

## 2. Dominio (reglas puras)

- [ ] 2.1 [US-4] `validarReserva({ vehiculo, bloqueado, prestamoActivo, now })` en `domain/reserva.ts`: devuelve el primer código que falla en el orden de E2 R1 → R5, o `null`. Sin `Date.now()`.
- [ ] 2.2 [US-4] Hora local en `Europe/Madrid` a partir de `now` para E2 R1 (07:00 a 22:00).
- [ ] 2.3 [US-4] Batería: un patinete necesita ≥ 20 %; una bici se ignora (E2 R5).

## 3. Infraestructura

- [ ] 3.1 [US-4] En `infra/db.ts`, tablas `reserva` y `prestamo` con `CREATE TABLE IF NOT EXISTS` (ver design.md, decisión 4).
- [ ] 3.2 [US-4] Funciones de acceso: leer vehículo, leer préstamo activo de un usuario, crear reserva y cambiar estado del vehículo.

## 4. Aplicación

- [ ] 4.1 [US-4] `application/reservas.ts`: `reservarVehiculo(db, { vehiculoId, usuarioId, now, bloqueado })` dentro de `db.transaction`; calcula `expiraEn = now + 10 min` (E2 R6).
- [ ] 4.2 [US-4] Recibe `bloqueado` como dato (E3 no implementada; design.md, riesgos).

## 5. HTTP

- [ ] 5.1 [US-4] `http/reservas.ts`: `POST /vehiculos/:id/reservar`. Lee la cabecera `X-Usuario-Id` (design.md, decisión 3). La hora y el bloqueo llegan por `AppDeps`: `reloj: () => Date` (en producción `() => new Date()`) y `bloqueado: (usuarioId) => boolean`, para que los tests fijen la hora (ADR-007).
- [ ] 5.2 [US-4] Montar el router en `createApp` (`app.ts`), bajo `/api`.
- [ ] 5.3 [US-4] Respuesta 201 `{ reservaId, vehiculoId, expiraEn }` y errores `{ code, message }` con el HTTP de ADR-004.

## 6. Verificación

- [ ] 6.1 [US-4] `npx vitest run` desde `apps/api`: los tests de CA1–CA12 pasan.
- [ ] 6.2 [US-4] `npm test` y `npm run build` en la raíz pasan.
- [ ] 6.3 [US-4] `npm run verificar -- US-4` genera `docs/qa/us-4.json` con todos los criterios cubiertos.
