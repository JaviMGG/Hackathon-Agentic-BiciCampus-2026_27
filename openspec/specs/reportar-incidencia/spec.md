# reportar-incidencia Specification

## Purpose

Permite al USUARIO reportar un problema de un vehículo con una descripción válida para que el operario lo repare.

## Requirements

### Requirement: E4.R1 Descripción de 5 a 200 caracteres
`POST /api/vehiculos/:id/incidencias` con `{ usuarioId, tipo, descripcion }` SHALL crear la incidencia (201, estado `ABIERTA`, gravedad derivada del tipo) solo si `descripcion` tiene entre 5 y 200 caracteres; si no, SHALL responder 422 `DESCRIPCION_INVALIDA`. Si fallan varias reglas, se devuelve la primera de la tabla de la épica.

#### Scenario: CA1 Descripción de 3 caracteres se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-005 DISPONIBLE
- **WHEN** u1 reporta OTRO en B-005 con descripción "mal"
- **THEN** responde 422 con { code: "DESCRIPCION_INVALIDA" } y no se crea ninguna incidencia

#### Scenario: CA2 Descripción de 4 caracteres se rechaza (justo por debajo del límite)
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-005 DISPONIBLE
- **WHEN** u1 reporta OTRO en B-005 con descripción "roto"
- **THEN** responde 422 con { code: "DESCRIPCION_INVALIDA" }

#### Scenario: CA3 Descripción de 5 caracteres se acepta (valor límite inferior)
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-005 DISPONIBLE
- **WHEN** u1 reporta OTRO en B-005 con descripción "ruido"
- **THEN** responde 201 con la incidencia en estado ABIERTA, gravedad LEVE y creadaEn igual al reloj

#### Scenario: CA4 Descripción de 200 caracteres se acepta (valor límite superior)
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-005 DISPONIBLE
- **WHEN** u1 reporta OTRO en B-005 con una descripción de 200 caracteres
- **THEN** responde 201

#### Scenario: CA5 Descripción de 201 caracteres se rechaza (justo por encima del límite)
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-005 DISPONIBLE
- **WHEN** u1 reporta OTRO en B-005 con una descripción de 201 caracteres
- **THEN** responde 422 con { code: "DESCRIPCION_INVALIDA" }

#### Scenario: CA16 Si fallan varias reglas, se devuelve la primera de la tabla
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-005 DISPONIBLE
- **WHEN** u1 reporta BATERIA en B-005 con descripción "mal"
- **THEN** responde 422 con { code: "DESCRIPCION_INVALIDA" } y no se crea ninguna incidencia

### Requirement: E4.R2 BATERIA solo en patinetes
El tipo `BATERIA` SHALL poder reportarse solo sobre un patinete; sobre una bici responde 422 `TIPO_NO_APLICABLE`.

#### Scenario: CA6 BATERIA sobre una bici se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-005 DISPONIBLE
- **WHEN** u1 reporta BATERIA en B-005 con una descripción válida
- **THEN** responde 422 con { code: "TIPO_NO_APLICABLE" }

#### Scenario: CA7 BATERIA sobre un patinete se acepta como LEVE
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y el patinete P-017 DISPONIBLE
- **WHEN** u1 reporta BATERIA en P-017 con una descripción válida
- **THEN** responde 201 con gravedad LEVE

### Requirement: E4.R3 Sin incidencias duplicadas
Un usuario SHALL NOT reportar el mismo `tipo` sobre el mismo vehículo si ya tiene una incidencia suya sin resolver (`ABIERTA` o `EN_REPARACION`); responde 409 `INCIDENCIA_DUPLICADA`.

#### Scenario: CA8 Mismo tipo sobre el mismo vehículo con una incidencia suya sin resolver se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 con una incidencia LUCES ABIERTA en B-004
- **WHEN** u1 reporta LUCES en B-004 con una descripción válida
- **THEN** responde 409 con { code: "INCIDENCIA_DUPLICADA" } y no se crea una segunda incidencia

#### Scenario: CA9 Mismo tipo sobre el mismo vehículo cuando la anterior ya está RESUELTA se acepta
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 con una incidencia LUCES RESUELTA en B-004 (preparado en el test)
- **WHEN** u1 reporta LUCES en B-004 con una descripción válida
- **THEN** responde 201

#### Scenario: CA10 Otro tipo sobre el mismo vehículo no es duplicada
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 con una incidencia LUCES ABIERTA en B-004
- **WHEN** u1 reporta OTRO en B-004 con una descripción válida
- **THEN** responde 201

#### Scenario: CA11 El mismo tipo reportado por otro usuario no es duplicada
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 con una incidencia LUCES ABIERTA en B-004
- **WHEN** u2 reporta LUCES en B-004 con una descripción válida
- **THEN** responde 201

### Requirement: E4.R4 Máximo 5 incidencias por usuario y día
Un usuario SHALL poder reportar como máximo 5 incidencias por día natural (Europe/Madrid); la sexta responde 409 `LIMITE_INCIDENCIAS` y el contador se reinicia al cambiar de día.

#### Scenario: CA12 La quinta incidencia del día de u1 se acepta (valor límite)
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 con 4 incidencias OTRO reportadas hoy sobre B-010, B-011, B-012 y B-013
- **WHEN** u1 reporta OTRO en B-014 con una descripción válida
- **THEN** responde 201

#### Scenario: CA13 La sexta incidencia del día de u1 se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 con 5 incidencias OTRO reportadas hoy sobre B-010 a B-014
- **WHEN** u1 reporta OTRO en B-015 con una descripción válida
- **THEN** responde 409 con { code: "LIMITE_INCIDENCIAS" } y no se crea ninguna incidencia

#### Scenario: CA14 El límite diario se reinicia al cambiar de día (Europe/Madrid)
- **GIVEN** el reloj en miércoles 2-dic-2026, 00:05 y u1 con 5 incidencias OTRO reportadas el 1-dic-2026 entre las 23:00 y las 23:55 (hora de Madrid) sobre B-010 a B-014
- **WHEN** u1 reporta OTRO en B-015 con una descripción válida
- **THEN** responde 201

### Requirement: E4.R6 Incidencia LEVE
Una incidencia `LEVE` SHALL NOT cambiar el estado del vehículo.

#### Scenario: CA15 Una incidencia LEVE no cambia el estado del vehículo
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-004 DISPONIBLE
- **WHEN** u1 reporta LUCES en B-004 con descripción "Luz trasera no enciende"
- **THEN** responde 201 y B-004 sigue DISPONIBLE
