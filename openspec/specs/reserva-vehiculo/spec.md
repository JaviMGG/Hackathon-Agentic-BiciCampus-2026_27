# reserva-vehiculo Specification

## Purpose

Regla de reserva de vehículos de BiciCampus: qué vehículo puede reservar un usuario, cuándo, y durante cuánto tiempo queda retenido antes de expirar.

Criterios: CA1–CA12 de `docs/historias/E2.md`, CA13 de `docs/historias/CR1.md` (CR1 C4) y CA14–CA19 refinados en el issue #18 (ADR-010). Convención de los escenarios: «u1 reserva B-001» = `POST /api/vehiculos/B-001/reservar` con cuerpo `{ "usuarioId": "u1" }` (sin autenticación real, E0); la hora se inyecta (ADR-007).

## Requirements

### Requirement: E2.R1 Horario de reserva
La reserva SHALL solo aceptarse entre las 07:00 y las 22:00, ambas incluidas, todos los días (hora de Europe/Madrid). Fuera de ese horario el sistema SHALL rechazar la petición con 422 y el código `FUERA_DE_SERVICIO`.

#### Scenario: CA1 (E2.R1) Reservar a las 06:59 se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 06:59 y la bici B-001 DISPONIBLE
- **WHEN** u1 reserva B-001
- **THEN** responde 422 con `{ code: "FUERA_DE_SERVICIO" }`

#### Scenario: CA2 (E2.R1) Reservar a las 07:00 se acepta (valor límite)
- **GIVEN** el reloj en martes 1-dic-2026, 07:00 y la bici B-001 DISPONIBLE
- **WHEN** u1 reserva B-001
- **THEN** responde 201 y B-001 queda RESERVADO

#### Scenario: CA3 (E2.R1) Reservar a las 22:01 se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 22:01 y la bici B-001 DISPONIBLE
- **WHEN** u1 reserva B-001
- **THEN** responde 422 con `{ code: "FUERA_DE_SERVICIO" }`

#### Scenario: CA14 (E2.R1) Reservar a las 22:00 se acepta (valor límite)
- **GIVEN** el reloj en martes 1-dic-2026, 22:00 y la bici B-001 DISPONIBLE
- **WHEN** u1 reserva B-001
- **THEN** responde 201 y B-001 queda RESERVADO

#### Scenario: CA15 (E2.R1, E2.R2) Si fallan R1 y R2, se devuelve la primera de la tabla
- **GIVEN** el reloj en martes 1-dic-2026, 06:59 y la bici B-060 en estado AVERIADO
- **WHEN** u1 reserva B-060
- **THEN** responde 422 con `{ code: "FUERA_DE_SERVICIO" }`

### Requirement: E2.R2 Vehículo disponible
La reserva SHALL solo aceptarse si el vehículo está DISPONIBLE. Un vehículo AVERIADO, RESERVADO (por otro usuario o por el mismo) o FUERA_DE_ESTACION (CR1 C4) SHALL rechazarse con 409 y el código `VEHICULO_NO_DISPONIBLE`. En reservar, el «mismo usuario» de R2 no cuenta: solo vale para desbloquear (US-5).

#### Scenario: CA4 (E2.R2) Reservar un vehículo averiado se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-060 en estado AVERIADO
- **WHEN** u1 reserva B-060
- **THEN** responde 409 con `{ code: "VEHICULO_NO_DISPONIBLE" }`

#### Scenario: CA5 (E2.R2) Reservar un vehículo ya reservado por otro usuario se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y el patinete P-003 RESERVADO por u2
- **WHEN** u1 reserva P-003
- **THEN** responde 409 con `{ code: "VEHICULO_NO_DISPONIBLE" }`

#### Scenario: CA6 (E2.R2, E2.R3) Si fallan R2 y R3, se devuelve la primera de la tabla
- **GIVEN** el reloj en miércoles 25-nov-2026, 09:10, u3 con préstamos excedidos el 2-nov y el 20-nov a las 10:00 (bloqueada hasta el 27-nov a las 10:00, E3 R5) y la bici B-060 AVERIADO
- **WHEN** u3 reserva B-060
- **THEN** responde 409 con `{ code: "VEHICULO_NO_DISPONIBLE" }`

#### Scenario: CA13 (CR1.C4, E2.R2) Reservar un patinete FUERA_DE_ESTACION se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y el patinete P-002 FUERA_DE_ESTACION en Z-01 con batería 96 %
- **WHEN** u1 reserva P-002
- **THEN** responde 409 con `{ code: "VEHICULO_NO_DISPONIBLE" }`, P-002 no queda RESERVADO y no se crea ninguna reserva

#### Scenario: CA16 (E2.R2) Reservar un vehículo que ya tienes reservado se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y el patinete P-002 RESERVADO por u1
- **WHEN** u1 reserva P-002
- **THEN** responde 409 con `{ code: "VEHICULO_NO_DISPONIBLE" }` (R2 va antes que R4)

### Requirement: E2.R3 Usuario no bloqueado
La reserva SHALL rechazarse con 409 y el código `USUARIO_BLOQUEADO` si el usuario está bloqueado por excesos de uso (E3 R5: 2 préstamos excedidos en 30 días bloquean 7 días desde el segundo).

#### Scenario: CA7 (E2.R3) Un usuario bloqueado no puede reservar
- **GIVEN** el reloj en miércoles 25-nov-2026, 09:10, u3 con préstamos excedidos el 2-nov y el 20-nov a las 10:00 (bloqueada hasta el 27-nov a las 10:00, E3 R5) y la bici B-001 DISPONIBLE
- **WHEN** u3 reserva B-001
- **THEN** responde 409 con `{ code: "USUARIO_BLOQUEADO" }`

### Requirement: E2.R4 Un préstamo o reserva a la vez
La reserva SHALL rechazarse con 409 y el código `PRESTAMO_ACTIVO` si el usuario ya tiene un préstamo en curso o una reserva activa (ACTIVA y sin caducar, E2 R6).

#### Scenario: CA8 (E2.R4, E2.Ejemplo "Doble") Con un préstamo en curso no se puede reservar otro vehículo
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 con B-001 EN_USO (préstamo en curso) y la bici B-002 DISPONIBLE
- **WHEN** u1 reserva B-002
- **THEN** responde 409 con `{ code: "PRESTAMO_ACTIVO" }`

#### Scenario: CA17 (E2.R4) Con una reserva activa no se puede reservar otro vehículo
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, u1 con P-002 RESERVADO por u1 y la bici B-002 DISPONIBLE
- **WHEN** u1 reserva B-002
- **THEN** responde 409 con `{ code: "PRESTAMO_ACTIVO" }` y B-002 sigue DISPONIBLE

### Requirement: E2.R5 Batería mínima de patinetes
Un patinete SHALL reservarse solo si su batería es ≥ 20 %. Con menos batería la reserva SHALL rechazarse con 409 y el código `BATERIA_INSUFICIENTE`. Las bicis no tienen batería y SHALL no verse afectadas por esta regla.

#### Scenario: CA9 (E2.R5) Reservar un patinete con 19 % de batería se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y el patinete P-018 DISPONIBLE con batería 19 %
- **WHEN** u1 reserva P-018
- **THEN** responde 409 con `{ code: "BATERIA_INSUFICIENTE" }`

#### Scenario: CA10 (E2.R5) Reservar un patinete con 20 % de batería se acepta (valor límite)
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y el patinete P-017 DISPONIBLE con batería 20 %
- **WHEN** u1 reserva P-017
- **THEN** responde 201 y P-017 queda RESERVADO

#### Scenario: CA11 (E2.R5) Una bici no se ve afectada por la regla de batería
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-001 DISPONIBLE, que no tiene batería (null)
- **WHEN** u1 reserva B-001
- **THEN** responde 201 y B-001 queda RESERVADO

### Requirement: E2.R6 Duración de la reserva
Una reserva SHALL durar 10 minutos desde su creación: el campo `expiraEn` SHALL ser la hora de creación más 10 minutos. Pasado ese plazo sin desbloqueo, la reserva caduca. El 201 SHALL devolver la reserva creada: `{ id, vehiculoId, usuarioId, creadaEn, expiraEn, estado: "ACTIVA" }`.

#### Scenario: CA12 (E2.R6, E2.Ejemplo "Reserva") Reserva de P-002 durante 10 minutos
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y el patinete P-002 DISPONIBLE con batería 96 %
- **WHEN** u1 reserva P-002
- **THEN** responde 201, P-002 queda RESERVADO y la reserva tiene `expiraEn` 09:20 y estado ACTIVA

### Requirement: ADR-009 Errores genéricos
Un vehículo que no existe SHALL responderse con 404 y el código `NO_ENCONTRADO`. Una petición sin `usuarioId` válido o con un usuario que no existe SHALL rechazarse con 422 y el código `PETICION_INVALIDA`, igual que en US-6: el usuario va en el cuerpo, no es un recurso de la URL.

#### Scenario: CA18 (ADR-009) Reservar un vehículo que no existe
- **GIVEN** el reloj en martes 1-dic-2026, 09:10
- **WHEN** u1 reserva B-999
- **THEN** responde 404 con `{ code: "NO_ENCONTRADO" }`

#### Scenario: CA19 (ADR-009) Petición sin usuario o con usuario inexistente
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-001 DISPONIBLE
- **WHEN** se reserva B-001 sin `usuarioId`, y después con `usuarioId` "u99"
- **THEN** responde 422 con `{ code: "PETICION_INVALIDA" }` las dos veces y B-001 sigue DISPONIBLE
