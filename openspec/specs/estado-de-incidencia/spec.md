# estado-de-incidencia Specification

## Purpose

Permite al OPERARIO pasar una incidencia de ABIERTA a EN_REPARACION y de EN_REPARACION a RESUELTA, sin saltos ni vueltas atrás, para dejar constancia del avance de cada reparación.

## Requirements

### Requirement: E4.R8 Solo el OPERARIO cambia el estado
`PATCH /api/incidencias/:id` con `{ usuarioId, estado }` SHALL aceptar solo al `OPERARIO`; a cualquier otro rol SHALL responder 409 `ROL_NO_AUTORIZADO` y la incidencia no cambia. Si fallan varias reglas, se devuelve la primera de la tabla de la épica (R8 antes que R9).

#### Scenario: CA1 El OPERARIO toma una incidencia ABIERTA
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la incidencia de B-060 ABIERTA (semilla)
- **WHEN** u4 pasa la incidencia a EN_REPARACION (PATCH /incidencias/:id con { usuarioId: u4, estado: EN_REPARACION })
- **THEN** responde 200 con la incidencia EN_REPARACION y B-060 sigue AVERIADO

#### Scenario: CA5 Un USUARIO no puede cambiar el estado de una incidencia
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la incidencia de B-060 ABIERTA (semilla)
- **WHEN** u1 pasa la incidencia a EN_REPARACION
- **THEN** responde 409 con { code: "ROL_NO_AUTORIZADO" } y la incidencia sigue ABIERTA

#### Scenario: CA6 Un GESTOR no puede cambiar el estado de una incidencia
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la incidencia de B-060 ABIERTA (semilla)
- **WHEN** u5 pasa la incidencia a EN_REPARACION
- **THEN** responde 409 con { code: "ROL_NO_AUTORIZADO" } y la incidencia sigue ABIERTA

#### Scenario: CA7 Si fallan varias reglas, se devuelve la primera de la tabla
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la incidencia de B-060 ABIERTA (semilla)
- **WHEN** u1 pasa la incidencia a RESUELTA
- **THEN** responde 409 con { code: "ROL_NO_AUTORIZADO" } y la incidencia sigue ABIERTA

### Requirement: E4.R9 Ciclo de vida sin saltos ni vuelta atrás
El estado de una incidencia SHALL seguir `ABIERTA` → `EN_REPARACION` → `RESUELTA`. Cualquier otra transición SHALL responder 409 `TRANSICION_INVALIDA` y la incidencia no cambia.

#### Scenario: CA2 Saltar de ABIERTA a RESUELTA se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la incidencia de B-060 ABIERTA (semilla)
- **WHEN** u4 pasa la incidencia de B-060 a RESUELTA
- **THEN** responde 409 con { code: "TRANSICION_INVALIDA" } y la incidencia sigue ABIERTA

#### Scenario: CA3 Volver de EN_REPARACION a ABIERTA se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la incidencia de B-060 EN_REPARACION (preparado en el test)
- **WHEN** u4 pasa la incidencia a ABIERTA
- **THEN** responde 409 con { code: "TRANSICION_INVALIDA" } y la incidencia sigue EN_REPARACION

#### Scenario: CA4 Volver de RESUELTA a EN_REPARACION se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la incidencia de B-060 RESUELTA (preparado en el test)
- **WHEN** u4 pasa la incidencia a EN_REPARACION
- **THEN** responde 409 con { code: "TRANSICION_INVALIDA" } y la incidencia sigue RESUELTA
