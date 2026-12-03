# Design

## Context

Ver proposal.md, sección «Why». Los criterios son CA1–CA12 de `docs/historias/E2.md`, CA13 de `docs/historias/CR1.md` (CR1 C4) y CA14–CA19, refinados en el issue #18 (ADR-010). Estos últimos solo viven en el issue, en este change y en los tests, así que `verificar` los listará como huérfanos.

Estado de main (con US-6 y US-8 ya fusionadas):

- `apps/api/src/infra/db.ts` ya tiene las tablas `usuario`, `prestamo` y `reserva` (llegaron con US-6). `reserva` es `(id, vehiculo_id, usuario_id, creada_en, expira_en, estado DEFAULT 'ACTIVA')`, con fechas en ISO 8601 UTC. `sembrarE2(db)` siembra los usuarios u1–u5. Esta historia no cambia el esquema.
- `apps/api/src/domain/reserva.ts` ya tiene `expiraReserva` y `reservaCaducada` (E2 R6, con test).
- `apps/api/src/domain/desbloqueo.ts` (US-6) tiene `dentroDeHorario(now)` para E2 R1 en `Europe/Madrid`, con las 07:00 y las 22:00 incluidas.
- `apps/api/src/domain/penalizacion.ts` tiene `bloqueoActivo(excesos, now)` (E3 R5: 2 excesos en 30 días bloquean 7 días desde el segundo). US-6 lo usa para R3 con el `fin` de los préstamos del usuario con `excedido = 1`.
- `createApp({ db, ahora })` (`app.ts`): la hora llega por `AppDeps.ahora: () => Date`, y las rutas que dependen de la hora solo se montan si hay `ahora` (ADR-007). `server.ts` pasa el reloj real.
- No hay autenticación real (E0): las historias de E2 reciben el usuario como `usuarioId` en el cuerpo (US-6, `http/desbloqueo.ts`).
- US-8 (`application/mantenimiento.ts`) marca como `CADUCADA` las reservas vencidas y devuelve el vehículo a `DISPONIBLE`.

## Goals / Non-Goals

**Goals:**
- Reservar un vehículo cumpliendo E2 R1–R6 y CR1 C4, con los códigos y estados HTTP de la épica y de ADR-004.
- Hora inyectada (ADR-007): el handler llama a `ahora()` una vez y el dominio recibe `now`.
- Comprobación y cambio de estado dentro de una transacción, para que dos reservas simultáneas no ganen las dos.
- Mismas convenciones que US-6 (identidad, reloj, bloqueo y R4), para que US-5 pueda reutilizarlas.

**Non-Goals:**
- Desbloqueo, devolución y caducidad automática (US-5 a US-8).
- Cambiar cómo se marca un exceso o cómo se calcula el bloqueo (E3, US-16): aquí solo se consume `bloqueoActivo`.
- Autenticación real (E0).

## Decisions

1. **Reglas en el dominio, como función pura.** `validarReserva({ vehiculo, bloqueado, prestamoActivo, now })` en `domain/reserva.ts` devuelve el primer código que falla, en el orden de la tabla de E2 (R1 → R5), o `null` si se puede reservar. Ninguna lectura del reloj dentro. R2: solo se reserva un vehículo `DISPONIBLE`; `AVERIADO`, `RESERVADO`, `EN_USO` y `FUERA_DE_ESTACION` (CR1 C4) dan `VEHICULO_NO_DISPONIBLE`. Un vehículo que el propio usuario ya tiene reservado también da `VEHICULO_NO_DISPONIBLE` y no `PRESTAMO_ACTIVO`, porque R2 va antes que R4 y en reservar no cuenta el «mismo usuario» (CA16). El dominio no necesita saber de quién es la reserva. Alternativa descartada: comprobar en el endpoint, que mezcla reglas con HTTP y no se puede testear sin Supertest.

2. **Horario con la zona de Madrid, 22:00 incluida.** R1 reutiliza `dentroDeHorario(now)` de `domain/desbloqueo.ts` (`Intl.DateTimeFormat` en `Europe/Madrid`): se acepta de 07:00:00 a 22:00:00, ambos incluidos, con el mismo criterio que US-6. CA14 fija las 22:00 y CA15 fija que R1 va antes que R2. Alternativa descartada: `getHours()`, que depende de la zona del servidor.

3. **Identidad del usuario: `usuarioId` en el cuerpo, como US-6.** `POST /api/vehiculos/:id/reservar` con cuerpo `{ usuarioId }` validado con zod. No hay autenticación real (E0). Un cuerpo sin `usuarioId` válido o un usuario que no existe da 422 `PETICION_INVALIDA`, y un vehículo que no existe da 404 `NO_ENCONTRADO` (ADR-009, CA18 y CA19). El usuario va en el cuerpo y no es un recurso de la URL, así que `u99` es una petición inválida y no un 404, como en US-6, US-7, US-11, US-19 y US-22. El CA19 del issue decía 404 para `u99`; se alineó a 422 al pasar la spec a main.

4. **Persistencia sin cambios de esquema.** Se usan las tablas que ya existen en main. Al reservar se inserta `reserva(id, vehiculo_id, usuario_id, creada_en = now, expira_en = expiraReserva(now), estado = 'ACTIVA')` y el vehículo pasa a `RESERVADO` sin cambiar `estacion_id` (un vehículo reservado sigue ocupando dock, E1 R2). Las fechas se guardan con `toISOString()`, para que la comparación `expira_en > now` de R4 funcione como texto, igual que en US-6.

5. **Transacción.** La aplicación ejecuta la lectura de estado, la validación y la escritura dentro de `db.transaction`, así que la reserva y el cambio a `RESERVADO` son atómicos.

6. **Capas.** `http/reservas.ts` (Express: valida con zod y llama a `ahora()`) → `application/reservas.ts` (transacción, consultas de excesos y de R4) → `domain/reserva.ts` (reglas puras) → `infra/db.ts` (esquema existente). El router recibe `(db, ahora)` y se monta en `createApp` dentro de `if (deps.ahora)`, junto a `desbloqueoRouter`. El dominio no importa nada de las demás capas.

7. **Respuesta 201: la reserva creada.** `{ id, vehiculoId, usuarioId, creadaEn, expiraEn, estado: "ACTIVA" }`, con las fechas en ISO 8601 UTC, como fija la convención del issue #18. Las épicas solo fijan el código 201 y el estado del vehículo. Devolver la reserva entera (en lugar del `{ reservaId, vehiculoId, expiraEn }` del primer borrador) sigue el patrón de US-6, que devuelve el préstamo creado.

8. **R3 con los excesos reales, no inyectado.** La aplicación lee el `fin` de los préstamos del usuario con `excedido = 1` y le pasa al dominio `bloqueado = bloqueoActivo(excesos, now) !== null`, como hace US-6. `AppDeps` no tiene ningún campo `bloqueado`. CA6 y CA7 usan los datos de E3 (ejemplo «Bloqueo»): u3 tiene dos préstamos `FINALIZADO` excedidos que terminan el 2-nov y el 20-nov a las 10:00, así que está bloqueada hasta el 27-nov a las 10:00. Por eso esos dos criterios fijan el reloj el 25-nov y no el 1-dic, porque el 1-dic u3 ya no está bloqueada.

9. **R4 cuenta préstamos y reservas.** `prestamoActivo` es cierto si el usuario tiene un `prestamo` `EN_CURSO` o una `reserva` `ACTIVA` con `expira_en > now`, con la misma consulta que US-6. Una reserva vencida que US-8 aún no ha marcado como `CADUCADA` no cuenta.

## Risks / Trade-offs

- **Límite de 22:00.** E2 R1 dice «de 07:00 a 22:00». El CA14 refinado acepta las 22:00:00 exactas, como `dentroDeHorario` de US-6, pero `docs/historias/E2.md` lo sigue listando como pendiente de confirmar en la épica. Si la épica dice otra cosa, cambian las dos historias a la vez.
- **Identidad sin autenticación.** `usuarioId` se puede falsificar. Es aceptable para el alcance del hackathon, pero hay que marcarlo como no seguro en la evidencia de seguridad.
- **Dónde vive el exceso.** Si E3 (US-16) cambia dónde se guarda un exceso, R3 se ajusta aquí y en US-6 a la vez.
- **Reserva vencida sin procesar.** Mientras el mantenimiento de US-8 no la marque `CADUCADA`, el vehículo sigue `RESERVADO` y R2 lo rechaza, aunque R4 ya no cuente esa reserva para su dueño.
- **Concurrencia.** `better-sqlite3` es síncrono y de un solo proceso, así que la transacción basta. Si se pasa a varios procesos, habrá que revisar esto.
