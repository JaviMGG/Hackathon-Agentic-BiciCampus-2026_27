# desbloqueo-reservado Specification

## Purpose

Permite al USUARIO desbloquear el vehículo que tiene reservado para iniciar el préstamo al momento, mientras la reserva siga vigente.

## Requirements

### Requirement: E2.R2 Reserva propia
El sistema SHALL permitir desbloquear un vehículo `RESERVADO` al usuario que lo reservó, creando el préstamo `EN_CURSO` con código `BC-XXXX`, pasando la reserva a `CONSUMIDA` y el vehículo a `EN_USO`. SHALL rechazar con 409 `VEHICULO_NO_DISPONIBLE` el desbloqueo de un vehículo reservado por otro usuario.

#### Scenario: CA1 Desbloquear mi reserva vigente inicia el préstamo
- **GIVEN** el reloj en martes 1-dic-2026, 09:15 y el patinete P-002 RESERVADO por u1 a las 09:10
- **WHEN** u1 desbloquea P-002
- **THEN** responde 201 con un código de préstamo BC-XXXX, P-002 queda EN_USO, la reserva queda CONSUMIDA y el préstamo queda EN_CURSO con la estación de origen de P-002

#### Scenario: CA5 Desbloquear una reserva de otro usuario se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:15 y el patinete P-003 RESERVADO por u1
- **WHEN** u2 desbloquea P-003
- **THEN** responde 409 con { code: "VEHICULO_NO_DISPONIBLE" }

### Requirement: E2.R1 Horario de servicio
El sistema SHALL rechazar con 422 `FUERA_DE_SERVICIO` el desbloqueo fuera de 07:00–22:00, aunque la reserva siga vigente.

#### Scenario: CA4 Desbloquear fuera de servicio se rechaza aunque la reserva siga vigente
- **GIVEN** el reloj en martes 1-dic-2026, 22:01 y el patinete P-002 RESERVADO por u1 a las 21:52 (la reserva aún no ha caducado)
- **WHEN** u1 desbloquea P-002
- **THEN** responde 422 con { code: "FUERA_DE_SERVICIO" }

### Requirement: E2.R3 Usuario bloqueado
El sistema SHALL rechazar con 409 `USUARIO_BLOQUEADO` el desbloqueo de un usuario bloqueado por excesos de uso (E3 R5), aunque tenga una reserva vigente.

#### Scenario: CA6 Un usuario bloqueado no puede desbloquear
- **GIVEN** el reloj en miércoles 25-nov-2026, 09:15, u3 con dos préstamos excedidos (2-nov y 20-nov, bloqueada hasta el 27-nov) y la bici B-001 RESERVADA por u3 a las 09:10
- **WHEN** u3 desbloquea B-001
- **THEN** responde 409 con { code: "USUARIO_BLOQUEADO" }

### Requirement: E2.R4 Un solo préstamo o reserva
El sistema SHALL rechazar con 409 `PRESTAMO_ACTIVO` el desbloqueo de un usuario con un préstamo `EN_CURSO`, o con una reserva `ACTIVA` de otro vehículo. La reserva que se está desbloqueando no cuenta.

#### Scenario: CA7 Con un préstamo en curso no se puede desbloquear otro vehículo
- **GIVEN** el reloj en martes 1-dic-2026, 09:15, u1 con B-001 EN_USO (préstamo en curso) y el patinete P-002 RESERVADO por u1
- **WHEN** u1 desbloquea P-002
- **THEN** responde 409 con { code: "PRESTAMO_ACTIVO" }

### Requirement: E2.R5 Batería mínima del patinete
El sistema SHALL rechazar con 409 `BATERIA_INSUFICIENTE` el desbloqueo de un patinete reservado con batería inferior al 20 %.

#### Scenario: CA8 Patinete reservado con 19 % de batería no se desbloquea
- **GIVEN** el reloj en martes 1-dic-2026, 09:15 y el patinete P-018 RESERVADO por u1 a las 09:10 con batería 19 %
- **WHEN** u1 desbloquea P-018
- **THEN** responde 409 con { code: "BATERIA_INSUFICIENTE" }

### Requirement: E2.R6 Reserva caducada
El sistema SHALL rechazar con 409 `RESERVA_CADUCADA` el desbloqueo cuando la reserva del usuario lleve 10 minutos o más, tanto si sigue `ACTIVA` como si el proceso de mantenimiento ya la pasó a `CADUCADA`. No cambia el estado del vehículo ni de la reserva. Una reserva caducada solo afecta a su titular.

#### Scenario: CA2 Desbloquear a los 9 minutos de la reserva se acepta
- **GIVEN** el reloj en martes 1-dic-2026, 09:19 y el patinete P-002 RESERVADO por u1 a las 09:10
- **WHEN** u1 desbloquea P-002
- **THEN** responde 201 con un código de préstamo BC-XXXX

#### Scenario: CA3 Desbloquear una reserva caducada por el proceso devuelve el error
- **GIVEN** el reloj en martes 1-dic-2026, 09:22, el patinete P-002 reservado por u1 a las 09:10 y el proceso de mantenimiento ha corrido a las 09:21 (P-002 DISPONIBLE, reserva CADUCADA)
- **WHEN** u1 desbloquea P-002
- **THEN** responde 409 con { code: "RESERVA_CADUCADA" } y P-002 sigue DISPONIBLE

#### Scenario: CA9 Una reserva vencida se rechaza aunque el proceso no haya corrido
- **GIVEN** el reloj en martes 1-dic-2026, 09:22 y el patinete P-002 RESERVADO por u1 a las 09:10, con la reserva todavía ACTIVA
- **WHEN** u1 desbloquea P-002
- **THEN** responde 409 con { code: "RESERVA_CADUCADA" } y P-002 sigue RESERVADO

#### Scenario: CA10 A los 10 minutos justos la reserva ya está caducada
- **GIVEN** el reloj en martes 1-dic-2026, 09:20 y el patinete P-002 RESERVADO por u1 a las 09:10, con la reserva todavía ACTIVA
- **WHEN** u1 desbloquea P-002
- **THEN** responde 409 con { code: "RESERVA_CADUCADA" }

#### Scenario: CA12 La caducidad solo afecta al titular de la reserva
- **GIVEN** el reloj en martes 1-dic-2026, 09:22, el patinete P-002 reservado por u1 a las 09:10 y el proceso de mantenimiento ha corrido a las 09:21 (P-002 DISPONIBLE, reserva CADUCADA)
- **WHEN** u2 desbloquea P-002
- **THEN** responde 201 con un código de préstamo BC-XXXX

### Requirement: E2 Orden de las reglas
Si fallan varias reglas a la vez, el sistema SHALL devolver la primera según el orden de la tabla de E2 (R1, R2, R3, R4, R5, R6).

#### Scenario: CA11 Si fallan R5 y R6 se devuelve R5
- **GIVEN** el reloj en martes 1-dic-2026, 09:25 y el patinete P-018 RESERVADO por u1 a las 09:10 con batería 19 %
- **WHEN** u1 desbloquea P-018
- **THEN** responde 409 con { code: "BATERIA_INSUFICIENTE" }
