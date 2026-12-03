# desbloqueo-vehiculos Specification

## Purpose

Permite al USUARIO desbloquear un vehículo disponible sin reservarlo antes para empezar a usarlo al momento, aplicando las reglas de E2.

## Requirements

### Requirement: E2.R1 Horario de servicio
El sistema SHALL rechazar con 422 `FUERA_DE_SERVICIO` todo desbloqueo fuera de 07:00–22:00 (hora de Europe/Madrid, todos los días).

#### Scenario: CA2 Desbloquear a las 06:59 se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 06:59 y la bici B-001 DISPONIBLE
- **WHEN** u1 desbloquea B-001
- **THEN** responde 422 con { code: "FUERA_DE_SERVICIO" }

#### Scenario: CA3 Desbloquear a las 22:05 se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 22:05 y la bici B-003 DISPONIBLE
- **WHEN** u1 desbloquea B-003
- **THEN** responde 422 con { code: "FUERA_DE_SERVICIO" }

#### Scenario: CA12 Desbloquear a las 07:00 se acepta (valor límite)
- **GIVEN** el reloj en martes 1-dic-2026, 07:00 y la bici B-001 DISPONIBLE
- **WHEN** u1 desbloquea B-001
- **THEN** responde 201 con un código de préstamo BC-XXXX

### Requirement: E2.R2 Vehículo disponible
El sistema SHALL rechazar con 409 `VEHICULO_NO_DISPONIBLE` el desbloqueo de un vehículo que no esté `DISPONIBLE` (incluye `FUERA_DE_ESTACION`, CR1 C4).

#### Scenario: CA4 Desbloquear un vehículo averiado se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-060 en estado AVERIADO
- **WHEN** u2 desbloquea B-060
- **THEN** responde 409 con { code: "VEHICULO_NO_DISPONIBLE" }

#### Scenario: CA11 Desbloquear un patinete FUERA_DE_ESTACION se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y el patinete P-002 FUERA_DE_ESTACION en Z-01 con batería 96 %
- **WHEN** u1 desbloquea P-002
- **THEN** responde 409 con { code: "VEHICULO_NO_DISPONIBLE" }

### Requirement: E2.R3 Usuario bloqueado
El sistema SHALL rechazar con 409 `USUARIO_BLOQUEADO` el desbloqueo de un usuario bloqueado por excesos de uso (E3 R5: 2 préstamos excedidos en 30 días bloquean 7 días desde el segundo).

#### Scenario: CA5 Un usuario bloqueado no puede desbloquear
- **GIVEN** el reloj en miércoles 25-nov-2026, 09:10, u3 con dos préstamos excedidos (2-nov y 20-nov, bloqueada hasta el 27-nov) y la bici B-001 DISPONIBLE
- **WHEN** u3 desbloquea B-001
- **THEN** responde 409 con { code: "USUARIO_BLOQUEADO" }

### Requirement: E2.R4 Un solo préstamo o reserva
El sistema SHALL rechazar con 409 `PRESTAMO_ACTIVO` el desbloqueo de un usuario que ya tenga un préstamo `EN_CURSO` o una reserva `ACTIVA`.

#### Scenario: CA6 Con B-001 en curso no se puede desbloquear B-002
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, u1 con B-001 EN_USO (préstamo en curso) y la bici B-002 DISPONIBLE
- **WHEN** u1 desbloquea B-002
- **THEN** responde 409 con { code: "PRESTAMO_ACTIVO" }

#### Scenario: CA13 Con una reserva en curso no se puede desbloquear otro vehículo
- **GIVEN** el reloj en martes 1-dic-2026, 09:15, u1 con el patinete P-002 RESERVADO por él a las 09:10 y la bici B-002 DISPONIBLE
- **WHEN** u1 desbloquea B-002
- **THEN** responde 409 con { code: "PRESTAMO_ACTIVO" }

### Requirement: E2.R5 Batería mínima del patinete
El sistema SHALL rechazar con 409 `BATERIA_INSUFICIENTE` el desbloqueo de un patinete con batería inferior al 20 %. Las bicis no tienen batería y no se ven afectadas.

#### Scenario: CA7 Desbloquear P-018 con 19 % se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y el patinete P-018 DISPONIBLE con batería 19 %
- **WHEN** u1 desbloquea P-018
- **THEN** responde 409 con { code: "BATERIA_INSUFICIENTE" }

#### Scenario: CA8 Desbloquear P-017 con 20 % se acepta (valor límite)
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y el patinete P-017 DISPONIBLE con batería 20 %
- **WHEN** u1 desbloquea P-017
- **THEN** responde 201 con un código de préstamo BC-XXXX y P-017 queda EN_USO

#### Scenario: CA9 Una bici no se ve afectada por la regla de batería
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-001 DISPONIBLE, que no tiene batería (null)
- **WHEN** u1 desbloquea B-001
- **THEN** responde 201

### Requirement: E2 Orden de las reglas
Si fallan varias reglas a la vez, el sistema SHALL devolver la primera según el orden de la tabla de E2 (R1, R2, R3, R4, R5).

#### Scenario: CA10 Si fallan R2 y R3 se devuelve R2
- **GIVEN** el reloj en miércoles 25-nov-2026, 09:10, u3 bloqueada (excesos del 2-nov y 20-nov) y la bici B-060 en estado AVERIADO
- **WHEN** u3 desbloquea B-060
- **THEN** responde 409 con { code: "VEHICULO_NO_DISPONIBLE" }

### Requirement: E2 Desbloqueo correcto
Al desbloquear con éxito el sistema SHALL crear un `Prestamo` `EN_CURSO` con código `BC-` + 4 caracteres alfanuméricos en mayúsculas, guardar la estación de origen del vehículo y poner el vehículo `EN_USO`.

#### Scenario: CA1 Desbloquear B-001 disponible inicia el préstamo
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-001 DISPONIBLE
- **WHEN** u1 desbloquea B-001
- **THEN** responde 201 con un código de préstamo BC-XXXX, B-001 queda EN_USO y el préstamo queda EN_CURSO con la estación de origen de B-001

### Requirement: ADR-009 Errores genéricos
El sistema SHALL responder 404 `NO_ENCONTRADO` si el vehículo no existe y 422 `PETICION_INVALIDA` si falta `usuarioId` o no corresponde a un usuario existente. En ambos casos el estado del vehículo no cambia.

#### Scenario: CA14 Desbloquear un vehículo que no existe devuelve 404
- **GIVEN** el reloj en martes 1-dic-2026, 09:10
- **WHEN** u1 desbloquea B-999, que no existe
- **THEN** responde 404 con { code: "NO_ENCONTRADO" }

#### Scenario: CA15 Una petición sin usuario válido se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-001 DISPONIBLE
- **WHEN** se desbloquea B-001 sin indicar usuario o con un usuario que no existe
- **THEN** responde 422 con { code: "PETICION_INVALIDA" } y B-001 sigue DISPONIBLE
