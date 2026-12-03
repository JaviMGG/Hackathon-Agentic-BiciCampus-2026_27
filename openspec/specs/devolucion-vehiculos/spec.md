# devolucion-vehiculos Specification

## Purpose

Permite al USUARIO devolver el vehículo de su préstamo en una estación con un dock libre, cerrando el préstamo y dejando el vehículo disponible.

## Requirements

### Requirement: E2.R7 Solo el titular devuelve
El sistema SHALL rechazar con 409 `NO_ES_TITULAR` la devolución hecha por un usuario que no es el titular del préstamo.

#### Scenario: CA1 Solo el titular puede devolver
- **GIVEN** el préstamo BC-XXXX de u1 en curso con B-001
- **WHEN** u2 devuelve ese préstamo en ST-05
- **THEN** responde 409 con { code: "NO_ES_TITULAR" }

### Requirement: E2.R8 Estación operativa
El sistema SHALL rechazar con 409 `ESTACION_NO_OPERATIVA` la devolución en una estación que no existe o no está activa.

#### Scenario: CA2 Devolver en una estación inactiva se rechaza
- **GIVEN** el préstamo de u1 en curso con B-001 y la estación ST-09 inactiva (en obras)
- **WHEN** u1 devuelve el préstamo en ST-09
- **THEN** responde 409 con { code: "ESTACION_NO_OPERATIVA" }

#### Scenario: CA3 Devolver en una estación inexistente se rechaza
- **GIVEN** el préstamo de u1 en curso con B-001
- **WHEN** u1 devuelve el préstamo en ST-99, que no existe
- **THEN** responde 409 con { code: "ESTACION_NO_OPERATIVA" }

### Requirement: E2.R9 Dock libre
El sistema SHALL rechazar con 409 `ESTACION_LLENA` la devolución en una estación sin ningún dock libre.

#### Scenario: CA4 Devolver en una estación sin docks libres se rechaza
- **GIVEN** el préstamo de u1 en curso con B-001 y la estación ST-07 con 12 vehículos de 12 de capacidad
- **WHEN** u1 devuelve el préstamo en ST-07
- **THEN** responde 409 con { code: "ESTACION_LLENA" }

### Requirement: E2 Orden de las reglas
Si fallan varias reglas a la vez, el sistema SHALL devolver la primera según el orden de la tabla de E2 (R7, R8, R9).

#### Scenario: CA5 Si fallan R7 y R8 se devuelve R7
- **GIVEN** el préstamo de u1 en curso con B-001 y la estación ST-09 inactiva
- **WHEN** u2 devuelve el préstamo en ST-09
- **THEN** responde 409 con { code: "NO_ES_TITULAR" }

### Requirement: E2.R10 Cierre del préstamo
Al devolver con éxito el sistema SHALL pasar el préstamo a `FINALIZADO` con su estación de destino y `fin`, dejar el vehículo `DISPONIBLE` en esa estación y calcular `minutos` redondeando hacia arriba la duración real. SHALL permitir devolver a cualquier hora, también después de las 22:00.

#### Scenario: CA6 Devolver B-001 en ST-05 a las 09:50
- **GIVEN** el reloj en martes 1-dic-2026, 09:50 y el préstamo de u1 con B-001 iniciado a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-05
- **THEN** responde 200 con minutos = 40, el préstamo queda FINALIZADO con estacionDestinoId ST-05 y B-001 queda DISPONIBLE en ST-05

#### Scenario: CA7 Los minutos se redondean hacia arriba
- **GIVEN** el reloj en martes 1-dic-2026, 09:50:30 y el préstamo de u1 con B-001 iniciado a las 09:10:00
- **WHEN** u1 devuelve el préstamo en ST-05
- **THEN** responde 200 con minutos = 41

#### Scenario: CA14 Devolver después de las 22:00 es posible
- **GIVEN** el reloj en martes 1-dic-2026, 22:05 y el préstamo de u1 con B-001 en curso
- **WHEN** u1 devuelve el préstamo en ST-05
- **THEN** responde 200 y el préstamo queda FINALIZADO

#### Scenario: CA15 Devolver con estacionId sigue funcionando tras el cambio de contrato
- **GIVEN** el reloj en martes 1-dic-2026, 09:50 y el préstamo de u1 con B-001 iniciado a las 09:10
- **WHEN** u1 devuelve el préstamo con { estacionId: "ST-05" }
- **THEN** responde 200 con minutos = 40 y B-001 queda DISPONIBLE en ST-05

### Requirement: E2.R11 Batería de los patinetes
Al devolver un patinete el sistema SHALL restar `⌊minutos / 3⌋` puntos de batería, con mínimo 0, usando los minutos redondeados hacia arriba. Una bici no cambia.

#### Scenario: CA8 Patinete devuelto tras 10 minutos pierde 3 puntos
- **GIVEN** el reloj en martes 1-dic-2026, 09:20 y el préstamo de u1 con P-017 (batería 20 %) iniciado a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-05
- **THEN** responde 200 y la batería de P-017 queda en 17 %

#### Scenario: CA9 La batería de un patinete no baja de 0
- **GIVEN** el reloj en martes 1-dic-2026, 09:20 y el préstamo de u1 con P-020 con la batería ajustada a 2 % iniciado a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-05
- **THEN** responde 200 y la batería de P-020 queda en 0 %

#### Scenario: CA10 Una bici no cambia al devolverla
- **GIVEN** el reloj en martes 1-dic-2026, 09:50 y el préstamo de u1 con B-001 (sin batería) iniciado a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-05
- **THEN** responde 200 y B-001 sigue sin batería (null)

#### Scenario: CA16 Un patinete devuelto en menos de 3 minutos no pierde batería
- **GIVEN** el reloj en martes 1-dic-2026, 09:12 y el préstamo de u1 con P-017 (batería 20 %) iniciado a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-05
- **THEN** responde 200 con minutos = 2 y la batería de P-017 sigue en 20 %

#### Scenario: CA17 La batería se calcula con los minutos redondeados hacia arriba
- **GIVEN** el reloj en martes 1-dic-2026, 09:12:30 y el préstamo de u1 con P-017 (batería 20 %) iniciado a las 09:10:00
- **WHEN** u1 devuelve el préstamo en ST-05
- **THEN** responde 200 con minutos = 3 y la batería de P-017 queda en 19 %

### Requirement: E2.R12 Préstamo excedido
Al devolver, el sistema SHALL marcar `excedido = true` si la duración supera las 4 h, y `false` en caso contrario.

#### Scenario: CA11 Préstamo de más de 4 h se marca excedido
- **GIVEN** el reloj en martes 1-dic-2026, 13:30 y el préstamo de u1 con B-001 iniciado a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-05
- **THEN** responde 200 con excedido = true (4 h 20 min)

#### Scenario: CA12 Exactamente 4 h no es exceso
- **GIVEN** el reloj en martes 1-dic-2026, 13:10 y el préstamo de u1 con B-001 iniciado a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-05
- **THEN** responde 200 con excedido = false

#### Scenario: CA13 Pasados 4 h 01 min sí es exceso
- **GIVEN** el reloj en martes 1-dic-2026, 13:11 y el préstamo de u1 con B-001 iniciado a las 09:10
- **WHEN** u1 devuelve el préstamo en ST-05
- **THEN** responde 200 con excedido = true

### Requirement: ADR-009 y ADR-011 Errores genéricos
El sistema SHALL responder 404 `NO_ENCONTRADO` si el préstamo no existe y 422 `PETICION_INVALIDA` si falta `usuarioId`, o si `usuarioId` no corresponde a un usuario existente, o si el cuerpo no trae ni `estacionId` ni `zonaId` (CR1 C2: con `zonaId` es una devolución libre, de US-9). SHALL responder también 404 `NO_ENCONTRADO` cuando el titular devuelve un préstamo que ya no está `EN_CURSO` (ADR-011); a cualquier otro usuario le sigue respondiendo E2 R7. En todos los casos el préstamo y el vehículo no cambian.

#### Scenario: CA18 Devolver un préstamo que no existe devuelve 404
- **GIVEN** el reloj en martes 1-dic-2026, 09:50
- **WHEN** u1 devuelve un préstamo que no existe en ST-05
- **THEN** responde 404 con { code: "NO_ENCONTRADO" }

#### Scenario: CA19 Una petición sin usuario válido, o sin estación ni zona, se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:50 y el préstamo de u1 con B-001 en curso
- **WHEN** se devuelve el préstamo sin indicar usuario, o con un usuario que no existe, o sin indicar ni estación ni zona
- **THEN** responde 422 con { code: "PETICION_INVALIDA" } y el préstamo sigue EN_CURSO

#### Scenario: CA20 Devolver un préstamo ya FINALIZADO no lo vuelve a cerrar
- **GIVEN** el préstamo de u1 con B-001 devuelto en ST-05 a las 09:50 y B-001 ya en uso por otra persona
- **WHEN** u1 devuelve otra vez el mismo préstamo en ST-02 a las 10:30
- **THEN** responde 404 con { code: "NO_ENCONTRADO" }, el préstamo sigue FINALIZADO con estacionDestinoId ST-05 y 40 minutos, y B-001 no se mueve
