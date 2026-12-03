# recogida-vehiculos Specification

## Purpose

Permite al OPERARIO recoger un vehículo que está fuera de estación y dejarlo en una estación, donde vuelve a estar disponible.

## Requirements

### Requirement: CR1.C7 Recogida por el OPERARIO
El sistema SHALL permitir al usuario con rol `OPERARIO` recoger un vehículo `FUERA_DE_ESTACION` con `POST /api/vehiculos/:id/recoger` y `{ estacionId }`: el vehículo pasa a `DISPONIBLE` en esa estación, sin zona y ocupando un dock, y su batería no cambia. SHALL rechazar con 409 `ROL_NO_AUTORIZADO` a cualquier otro rol, sin cambiar el vehículo. SHALL rechazar con 409 `VEHICULO_NO_DISPONIBLE` (el código de E2 R2) la recogida de un vehículo que no está `FUERA_DE_ESTACION`, sin cambiarlo.

#### Scenario: CA1 El OPERARIO recoge P-017 hacia ST-02
- **GIVEN** P-017 FUERA_DE_ESTACION en Z-01 con batería 17 %, la estación ST-02 con docks libres y u4 con rol OPERARIO
- **WHEN** u4 recoge P-017 con POST /vehiculos/P-017/recoger y { estacionId: "ST-02" }
- **THEN** responde 200 con P-017 DISPONIBLE en ST-02 y sin zona, y P-017 ocupa un dock de ST-02

#### Scenario: CA2 Recoger no recarga la batería
- **GIVEN** P-017 FUERA_DE_ESTACION en Z-01 con batería 17 % y u4 con rol OPERARIO
- **WHEN** u4 recoge P-017 hacia ST-02
- **THEN** la batería de P-017 sigue en 17 % (por debajo del 20 % de E2 R5, así que reservarlo se rechaza con BATERIA_INSUFICIENTE; esa regla es de US-4)

#### Scenario: CA3 Un USUARIO no puede recoger vehículos
- **GIVEN** P-017 FUERA_DE_ESTACION en Z-01 y u1 con rol USUARIO
- **WHEN** u1 recoge P-017 con { estacionId: "ST-02" }
- **THEN** responde 409 con { code: "ROL_NO_AUTORIZADO" } y P-017 sigue FUERA_DE_ESTACION

#### Scenario: CA6 Un GESTOR tampoco puede recoger vehículos
- **GIVEN** P-017 FUERA_DE_ESTACION en Z-01 y u5 con rol GESTOR
- **WHEN** u5 recoge P-017 con { estacionId: "ST-02" }
- **THEN** responde 409 con { code: "ROL_NO_AUTORIZADO" } y P-017 sigue FUERA_DE_ESTACION

#### Scenario: CA11 Solo se recoge un vehículo FUERA_DE_ESTACION
- **GIVEN** B-001 DISPONIBLE en ST-01 y u4 con rol OPERARIO
- **WHEN** u4 recoge B-001 con { estacionId: "ST-02" }
- **THEN** responde 409 con { code: "VEHICULO_NO_DISPONIBLE" } y B-001 sigue DISPONIBLE en ST-01; lo mismo con un vehículo EN_USO, que conserva su préstamo

### Requirement: E2.R8 Estación operativa
El sistema SHALL rechazar con 409 `ESTACION_NO_OPERATIVA` la recogida en una estación que no existe o no está activa, sin cambiar el vehículo.

#### Scenario: CA5 Recoger en una estación inactiva se rechaza
- **GIVEN** P-017 FUERA_DE_ESTACION en Z-01 y la estación ST-09 inactiva
- **WHEN** u4 recoge P-017 con { estacionId: "ST-09" }
- **THEN** responde 409 con { code: "ESTACION_NO_OPERATIVA" } y P-017 sigue FUERA_DE_ESTACION

#### Scenario: CA7 Recoger en una estación que no existe se rechaza
- **GIVEN** P-017 FUERA_DE_ESTACION en Z-01 y u4 con rol OPERARIO
- **WHEN** u4 recoge P-017 con { estacionId: "ST-99" }, que no existe
- **THEN** responde 409 con { code: "ESTACION_NO_OPERATIVA" } y P-017 sigue FUERA_DE_ESTACION

### Requirement: E2.R9 Dock libre
El sistema SHALL rechazar con 409 `ESTACION_LLENA` la recogida en una estación sin ningún dock libre, sin cambiar el vehículo.

#### Scenario: CA4 Recoger en una estación sin docks libres se rechaza
- **GIVEN** P-017 FUERA_DE_ESTACION en Z-01 y la estación ST-07 con 12 vehículos de 12 de capacidad
- **WHEN** u4 recoge P-017 con { estacionId: "ST-07" }
- **THEN** responde 409 con { code: "ESTACION_LLENA" } y P-017 sigue FUERA_DE_ESTACION

### Requirement: CR1 Orden de las reglas
Si fallan varias reglas a la vez, el sistema SHALL devolver primero el rol, después el estado del vehículo (CA11), después E2 R8 y después E2 R9.

#### Scenario: CA8 Si fallan el rol y la estación se devuelve el rol
- **GIVEN** P-017 FUERA_DE_ESTACION en Z-01 y la estación ST-09 inactiva
- **WHEN** u1, con rol USUARIO, recoge P-017 con { estacionId: "ST-09" }
- **THEN** responde 409 con { code: "ROL_NO_AUTORIZADO" }

### Requirement: ADR-009 Errores genéricos
El sistema SHALL responder 404 `NO_ENCONTRADO` si el vehículo no existe y 422 `PETICION_INVALIDA` si falta `usuarioId` o `estacionId`, o si `usuarioId` no corresponde a un usuario existente. La validación del cuerpo se hace antes de comprobar el rol. En ambos casos el vehículo no cambia.

#### Scenario: CA9 Recoger un vehículo que no existe devuelve 404
- **GIVEN** u4 con rol OPERARIO
- **WHEN** u4 recoge P-999, que no existe, con { estacionId: "ST-02" }
- **THEN** responde 404 con { code: "NO_ENCONTRADO" }

#### Scenario: CA10 Una petición sin usuario o sin estación válidos se rechaza
- **GIVEN** P-017 FUERA_DE_ESTACION en Z-01
- **WHEN** se recoge P-017 sin indicar usuario, o con un usuario que no existe, o sin indicar estación
- **THEN** responde 422 con { code: "PETICION_INVALIDA" } y P-017 sigue FUERA_DE_ESTACION
