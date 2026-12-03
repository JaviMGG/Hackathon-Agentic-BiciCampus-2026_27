# Proposal

Historia [US-4] «Reservar un vehículo» · issue #18 · épica E2 (`docs/epicas/E2.md`), modificada por CR1 C4 (`docs/epicas/CR1.md`).

## Why

Un usuario necesita asegurarse de que el vehículo que quiere le espera cuando llega a por él. La reserva retiene un vehículo disponible durante 10 minutos (E2 R6) y aplica las reglas de acceso de E2 R1–R5 antes de retenerlo.

## What Changes

- Nuevo endpoint `POST /api/vehiculos/:id/reservar` con cuerpo `{ usuarioId }`, igual que US-6 (no hay autenticación real, E0). Si se cumplen las reglas, crea una reserva `ACTIVA`, deja el vehículo en `RESERVADO` y responde 201 con la reserva `{ id, vehiculoId, usuarioId, creadaEn, expiraEn, estado: "ACTIVA" }`, con `expiraEn = creadaEn + 10 min`. Vehículo inexistente → 404 `NO_ENCONTRADO`; sin `usuarioId` válido o con un usuario inexistente → 422 `PETICION_INVALIDA` (ADR-009).
- Validación de las reglas en el orden de la tabla de E2 (la primera que falle es la que se devuelve):
  1. **R1** Horario de 07:00 a 22:00, ambas incluidas → `FUERA_DE_SERVICIO` (422).
  2. **R2** El vehículo debe estar `DISPONIBLE`. `AVERIADO`, `RESERVADO` (también por el mismo usuario), `EN_USO` y `FUERA_DE_ESTACION` (CR1 C4) → `VEHICULO_NO_DISPONIBLE` (409).
  3. **R3** El usuario no puede estar bloqueado por excesos. Se calcula con `bloqueoActivo` (E3 R5) a partir de sus préstamos con `excedido = 1`, como en US-6 → `USUARIO_BLOQUEADO` (409).
  4. **R4** El usuario no puede tener otra reserva `ACTIVA` sin caducar ni un préstamo `EN_CURSO` → `PRESTAMO_ACTIVO` (409).
  5. **R5** Un patinete necesita batería ≥ 20 % → `BATERIA_INSUFICIENTE` (409). Las bicis no tienen batería.
  6. **R6** La reserva dura 10 minutos (`expiraEn`).
- La hora llega por `createApp({ db, ahora })` (ADR-007) y el dominio la recibe como `now: Date` (zona `Europe/Madrid`). Nunca se lee el reloj dentro de la regla.
- Sin cambios de esquema: se usan las tablas `usuario`, `prestamo` y `reserva` que ya existen en main (US-6).

**Breaking:** no.

## Alcance

- CA1–CA12 de `docs/historias/E2.md` (E2 R1–R6). CA6 y CA7 están refinados en el issue al 25-nov, con los excesos de u3 de E3 (ejemplo «Bloqueo»), y CA12 comprueba también la reserva.
- CA13 de `docs/historias/CR1.md` (CR1 C4 sobre E2 R2): un patinete `FUERA_DE_ESTACION` no se puede reservar.
- CA14–CA19, refinados en el issue #18 (ADR-010): las 22:00 se aceptan (CA14), R1 va antes que R2 (CA15), un vehículo reservado por uno mismo da `VEHICULO_NO_DISPONIBLE` (CA16), con una reserva activa no se puede reservar otro vehículo (CA17, E2 R4) y los errores de ADR-009 (CA18 y CA19). En CA19, `u99` da 422 `PETICION_INVALIDA`, como en US-6.

## Capabilities

### New Capabilities

- `reserva-vehiculo`: reglas de reserva de un vehículo por un usuario (horario, disponibilidad, bloqueo, préstamo o reserva activos, batería y duración de la reserva). Cubre E2 R1–R6 en su parte de reserva y CR1 C4 sobre E2 R2.

### Modified Capabilities

Ninguna. No existen specs principales todavía (`openspec/specs/` está vacío).

## Fuera de alcance

- Desbloquear un vehículo, reservado o no (US-5, US-6): aquí solo se reserva.
- Caducidad automática de reservas y marcado de préstamos excedidos (US-8).
- Devolución (US-7).
- Cómo se marca un exceso o cómo se calcula el bloqueo (E3 R5, US-16): esta historia reutiliza `bloqueoActivo` tal como está en main.
- Autenticación real (E0).
- Interfaz de usuario y pantallas.

## Preguntas abiertas

Ninguna que bloquee la spec. Las 22:00 exactas se aceptan (CA14), igual que en US-6 (design.md, decisión 2 y riesgos). `docs/historias/E2.md` sigue listándolo como pendiente de confirmar en la épica.

## Impact

- API: nueva ruta `POST /api/vehiculos/:id/reservar` bajo `/api` (capa `http`), montada en `createApp` solo cuando hay `ahora`.
- Aplicación: caso de uso de reserva (`application/reservas.ts`), que lee los excesos y la reserva o el préstamo activo del usuario y escribe en una transacción.
- Dominio: `validarReserva` en `apps/api/src/domain/reserva.ts`, junto a `expiraReserva` y `reservaCaducada` (E2 R6). Reutiliza `bloqueoActivo` (`penalizacion.ts`) y `dentroDeHorario` (`desbloqueo.ts`).
- Infraestructura: sin cambios de esquema.
- Trazabilidad: tests `[US-4] CAn` en `apps/api/src/domain/reserva-vehiculo.test.ts` (CA1–CA11 y CA13–CA16) y en `apps/api/src/http/reservas.test.ts` (CA1–CA19). `verificar` listará CA14–CA19 como huérfanos, porque no están en `docs/historias/`.
