# Design

## Context

Ver proposal.md, sección «Why». Estado actual del código:

- `apps/api/src/infra/db.ts` crea `estacion`, `zona` y `vehiculo`. **No hay** tablas de reserva, préstamo ni usuario.
- `apps/api/src/domain/reserva.ts` ya tiene `expiraReserva` y `reservaCaducada` (E2 R6, con test).
- `createApp(deps)` monta los routers bajo `/api` y recibe la base inyectada; `estacionesRouter` es el patrón a seguir.
- No hay autenticación: la épica no define cómo se identifica al usuario que reserva.
- E3 (bloqueo por excesos) no está implementada.

## Goals / Non-Goals

**Goals:**
- Reservar un vehículo cumpliendo E2 R1–R6, con los códigos y estados HTTP de la épica y de ADR-004.
- Hora inyectada en el dominio; la aplicación es quien obtiene la hora real (ADR-007).
- Comprobación y cambio de estado dentro de una transacción, para que dos reservas simultáneas no ganen las dos.

**Non-Goals:**
- Desbloqueo, devolución, caducidad automática (US-5 a US-8).
- Cálculo del bloqueo por excesos (E3): se recibe como dato.
- Autenticación real: la identidad del usuario se trata como entrada de la petición (ver Decisiones, 3).

## Decisions

1. **Reglas en el dominio, como función pura.** `validarReserva({ vehiculo, bloqueado, prestamoActivo, now })` devuelve el primer código que falla, en el orden de la tabla de E2 (R1 → R5), o `null` si se puede reservar. Ninguna lectura del reloj dentro. Alternativa descartada: comprobar en el endpoint, que mezcla reglas con HTTP y no se puede testear sin Supertest.

2. **Horario con la zona de Madrid.** La hora local se obtiene con `Intl.DateTimeFormat` en `Europe/Madrid` desde el `now` recibido. Alternativa descartada: `getHours()`, que depende de la zona del servidor.

3. **Identidad del usuario.** Se propone la cabecera `X-Usuario-Id` (p. ej. `u1`) como entrada provisional. **Pregunta abierta:** la épica no define la autenticación; confirmar con el coach antes de implementar.

4. **Persistencia.** Dos tablas nuevas en `infra/db.ts` con `CREATE TABLE IF NOT EXISTS`:
   - `reserva(id, vehiculo_id, usuario_id, creada_en, expira_en)`, con `expira_en` en ISO UTC.
   - `prestamo(id, vehiculo_id, usuario_id, estado)`, donde `estado` es `EN_CURSO` o `FINALIZADO`; aquí solo se lee, para R4.
   Alternativa descartada: guardar la reserva solo como estado del vehículo; no permite a R4 saber de qué usuario es la reserva.

5. **Transacción.** La aplicación ejecuta lectura de estado, validación y escritura dentro de `db.transaction`, así que la reserva y el cambio a `RESERVADO` son atómicos.

6. **Capas.** `http/reservas.ts` (Express, obtiene `new Date()` y la cabecera) → `application/reservas.ts` (transacción, consultas) → `domain/reserva.ts` (reglas puras) → `infra/db.ts` (esquema). El dominio no importa nada de las demás capas.

7. **Respuesta 201.** `{ reservaId, vehiculoId, expiraEn }`. Las épicas solo fijan el código 201 y el estado del vehículo, así que el cuerpo es una decisión de este diseño.

## Risks / Trade-offs

- **Límite de 22:00.** E2 R1 dice «de 07:00 a 22:00» pero el criterio CA3 solo fija 22:01. **Pregunta abierta:** ¿se acepta una reserva a las 22:00:00 exactas? Este diseño la acepta (incluido), a falta de confirmación.
- **Bloqueo de E3.** Sin E3, R3 se prueba con un `bloqueado: boolean` inyectado. Cuando exista E3, la aplicación pasará el valor real; el dominio no cambia.
- **Identidad sin autenticación.** `X-Usuario-Id` se puede falsificar. Aceptable para el alcance del hackathon; hay que marcarlo como no seguro en la evidencia de seguridad.
- **Concurrencia.** `better-sqlite3` es síncrono y de un solo proceso, así que la transacción basta. Si se pasa a varios procesos, habrá que revisar esto.
