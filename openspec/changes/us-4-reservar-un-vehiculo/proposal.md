# Proposal

Historia [US-4] «Reservar un vehículo» · issue #18 · épica E2 (`docs/epicas/E2.md`).

## Why

Un usuario necesita asegurarse de que el vehículo que quiere le espera cuando llega a por él. La reserva retiene un vehículo disponible durante 10 minutos (E2 R6) y aplica las reglas de acceso de E2 R1–R5 antes de retenerlo.

## What Changes

- Nuevo endpoint `POST /vehiculos/:id/reservar` que, si se cumplen las reglas, deja el vehículo en `RESERVADO` con `expiraEn = creadaEn + 10 min`.
- Validación de las reglas en el orden de la tabla de E2 (la primera que falle es la que se devuelve):
  1. **R1** Horario de 07:00 a 22:00 → `FUERA_DE_SERVICIO` (422).
  2. **R2** El vehículo debe estar `DISPONIBLE` → `VEHICULO_NO_DISPONIBLE` (409).
  3. **R3** El usuario no puede estar bloqueado por excesos → `USUARIO_BLOQUEADO` (409).
  4. **R4** El usuario no puede tener otra reserva o préstamo en curso → `PRESTAMO_ACTIVO` (409).
  5. **R5** Un patinete necesita batería ≥ 20 % → `BATERIA_INSUFICIENTE` (409). Las bicis no tienen batería.
  6. **R6** La reserva dura 10 minutos (`expiraEn`).
- La hora llega como parámetro (`now: Date`, zona `Europe/Madrid`), nunca se lee el reloj dentro de la regla (ADR-007).

**Breaking:** no.

## Capabilities

### New Capabilities

- `reserva-vehiculo`: reglas de reserva de un vehículo por un usuario (horario, disponibilidad, bloqueo, préstamo activo, batería y duración de la reserva). Cubre E2 R1–R6 en su parte de reserva.

### Modified Capabilities

Ninguna. No existen specs principales todavía (`openspec list --specs` está vacío).

## Fuera de alcance

- Desbloquear un vehículo reservado o no (US-5, US-6): aquí solo se reserva.
- Caducidad automática de reservas y marcado de préstamos excedidos (US-8).
- Devolución (US-7).
- Cálculo del bloqueo por excesos (E3 R5, US-16): esta historia solo **consume** el indicador de usuario bloqueado.
- Interfaz de usuario y pantallas.

## Preguntas abiertas

- **Indicador de bloqueo**: la regla R3 necesita saber si el usuario está bloqueado. Se asume que la capa de dominio recibe ese dato ya calculado; cómo se calcula es de E3, fuera de esta historia.
- **Identificadores de usuario**: los escenarios usan `u1` y `u2` de los datos semilla de E0/E1. Se asume que la semilla los provee.

## Impact

- API: nueva ruta `POST /vehiculos/:id/reservar` bajo `/api` (capa `http`).
- Aplicación: caso de uso de reserva (capa `application`), que obtiene la hora y la pasa al dominio.
- Dominio: funciones puras de reserva en `apps/api/src/domain/` (ya existe `reserva.ts` con `expiraReserva` y `reservaCaducada` de E2 R6).
- Infraestructura: lectura y escritura de vehículos y reservas en SQLite; sin cambios de esquema fuera de lo que requiera la reserva.
- Trazabilidad: tests `[US-4] CAk` en `apps/api/src/domain/reserva.test.ts` y en `apps/api/src/http/`.
