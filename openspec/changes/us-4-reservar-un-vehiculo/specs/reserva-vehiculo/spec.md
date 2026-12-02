# Spec Delta

## Purpose

Regla de reserva de vehículos de BiciCampus: qué vehículo puede reservar un usuario, cuándo, y durante cuánto tiempo queda retenido antes de expirar.

## ADDED Requirements

### Requirement: E2.R1 Horario de reserva
La reserva SHALL solo aceptarse entre las 07:00 y las 22:00, todos los días. Fuera de ese horario el sistema SHALL rechazar la petición con 422 y el código `FUERA_DE_SERVICIO`.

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

### Requirement: E2.R2 Vehículo disponible
La reserva SHALL solo aceptarse si el vehículo está DISPONIBLE. Un vehículo AVERIADO o ya RESERVADO por otro usuario SHALL rechazarse con 409 y el código `VEHICULO_NO_DISPONIBLE`.

#### Scenario: CA4 (E2.R2) Reservar un vehículo averiado se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-060 en estado AVERIADO
- **WHEN** u1 reserva B-060
- **THEN** responde 409 con `{ code: "VEHICULO_NO_DISPONIBLE" }`

#### Scenario: CA5 (E2.R2) Reservar un vehículo ya reservado por otro usuario se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y el patinete P-003 RESERVADO por u2
- **WHEN** u1 reserva P-003
- **THEN** responde 409 con `{ code: "VEHICULO_NO_DISPONIBLE" }`

#### Scenario: CA6 (E2.R2, E2.R3) Si fallan R2 y R3, se devuelve la primera de la tabla
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, un usuario bloqueado por excesos de uso (E3) y la bici B-060 AVERIADO
- **WHEN** ese usuario reserva B-060
- **THEN** responde 409 con `{ code: "VEHICULO_NO_DISPONIBLE" }`

### Requirement: E2.R3 Usuario no bloqueado
La reserva SHALL rechazarse con 409 y el código `USUARIO_BLOQUEADO` si el usuario está bloqueado por excesos de uso (E3).

#### Scenario: CA7 (E2.R3) Un usuario bloqueado no puede reservar
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, un usuario bloqueado por excesos de uso (E3) y la bici B-001 DISPONIBLE
- **WHEN** ese usuario reserva B-001
- **THEN** responde 409 con `{ code: "USUARIO_BLOQUEADO" }`

### Requirement: E2.R4 Un préstamo o reserva a la vez
La reserva SHALL rechazarse con 409 y el código `PRESTAMO_ACTIVO` si el usuario ya tiene un préstamo en curso o una reserva activa.

#### Scenario: CA8 (E2.R4, E2.Ejemplo "Doble") Con un préstamo en curso no se puede reservar otro vehículo
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 con B-001 EN_USO (préstamo en curso) y la bici B-002 DISPONIBLE
- **WHEN** u1 reserva B-002
- **THEN** responde 409 con `{ code: "PRESTAMO_ACTIVO" }`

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
Una reserva SHALL durar 10 minutos desde su creación: el campo `expiraEn` SHALL ser la hora de creación más 10 minutos. Pasado ese plazo sin desbloqueo, la reserva caduca.

#### Scenario: CA12 (E2.R6, E2.Ejemplo "Reserva") Reserva de P-002 durante 10 minutos
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y el patinete P-002 DISPONIBLE con batería 96 %
- **WHEN** u1 reserva P-002
- **THEN** responde 201 y P-002 queda RESERVADO con `expiraEn` 09:20
