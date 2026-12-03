# zonas Specification

## Purpose

Permite al GESTOR crear zonas libres o prohibidas para decidir dónde se pueden dejar los patinetes, y consultar las zonas existentes.

## Requirements

### Requirement: CR1.C1 Creación de zonas por el GESTOR
El sistema SHALL permitir al usuario con rol `GESTOR` crear una zona con `nombre` y `tipo` (`LIBRE` o `PROHIBIDA`), asignándole el siguiente id `Z-NN` libre, y devolverla con 201. SHALL rechazar con 409 `ROL_NO_AUTORIZADO` a cualquier otro rol, sin crear ninguna zona.

#### Scenario: CA1 El GESTOR crea una zona de tipo LIBRE
- **GIVEN** la semilla de CR1 (Z-01, Z-02 y Z-03) y u5 con rol GESTOR
- **WHEN** u5 crea la zona «Parque Científico» de tipo LIBRE
- **THEN** responde 201 con la zona { id: "Z-04", nombre: "Parque Científico", tipo: "LIBRE" } y la zona queda guardada

#### Scenario: CA4 El GESTOR crea una zona de tipo PROHIBIDA
- **GIVEN** la semilla de CR1 y u5 con rol GESTOR
- **WHEN** u5 crea la zona «Jardín Botánico» de tipo PROHIBIDA
- **THEN** responde 201 con la zona { id: "Z-04", nombre: "Jardín Botánico", tipo: "PROHIBIDA" }

#### Scenario: CA2 Un USUARIO no puede crear zonas
- **GIVEN** la semilla de CR1 y u1 con rol USUARIO
- **WHEN** u1 intenta crear una zona
- **THEN** responde 409 con { code: "ROL_NO_AUTORIZADO" } y no se crea ninguna zona

#### Scenario: CA5 Un OPERARIO tampoco puede crear zonas
- **GIVEN** la semilla de CR1 y u4 con rol OPERARIO
- **WHEN** u4 intenta crear una zona
- **THEN** responde 409 con { code: "ROL_NO_AUTORIZADO" } y no se crea ninguna zona

### Requirement: CR1.C1 Semilla y consulta de zonas
El sistema SHALL sembrar las zonas Z-01 «Explanada del Ágora» `LIBRE`, Z-02 «Paseo peatonal del Rectorado» `PROHIBIDA` y Z-03 «Aparcamiento ETSID» `LIBRE`, y SHALL listar las zonas ordenadas por id con `GET /api/zonas`, incluidas las creadas después.

#### Scenario: CA3 Las tres zonas sembradas existen con su tipo
- **GIVEN** la semilla de CR1
- **WHEN** se consultan las zonas
- **THEN** existen Z-01 «Explanada del Ágora» LIBRE, Z-02 «Paseo peatonal del Rectorado» PROHIBIDA y Z-03 «Aparcamiento ETSID» LIBRE, ordenadas por id

#### Scenario: CA6 Una zona creada aparece al consultar las zonas
- **GIVEN** la semilla de CR1 y la zona Z-04 «Parque Científico» creada por u5
- **WHEN** se consultan las zonas
- **THEN** aparecen cuatro zonas, Z-01 a Z-04, y Z-04 es «Parque Científico» de tipo LIBRE

### Requirement: ADR-009 Errores genéricos
El sistema SHALL responder 422 `PETICION_INVALIDA`, sin crear ninguna zona, si el `tipo` no es `LIBRE` ni `PROHIBIDA`, si falta el `nombre` o está vacío, o si falta `usuarioId` o no corresponde a un usuario existente. La validación del cuerpo se hace antes de comprobar el rol.

#### Scenario: CA7 Un tipo de zona desconocido se rechaza
- **GIVEN** la semilla de CR1 y u5 con rol GESTOR
- **WHEN** u5 crea una zona con tipo MIXTA
- **THEN** responde 422 con { code: "PETICION_INVALIDA" } y no se crea ninguna zona

#### Scenario: CA8 Una zona sin nombre se rechaza
- **GIVEN** la semilla de CR1 y u5 con rol GESTOR
- **WHEN** u5 crea una zona de tipo LIBRE con el nombre vacío o sin nombre
- **THEN** responde 422 con { code: "PETICION_INVALIDA" } y no se crea ninguna zona

#### Scenario: CA9 Una petición sin usuario válido se rechaza
- **GIVEN** la semilla de CR1
- **WHEN** se crea una zona sin indicar usuario o con un usuario que no existe
- **THEN** responde 422 con { code: "PETICION_INVALIDA" } y no se crea ninguna zona
