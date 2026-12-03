# cola-de-incidencias Specification

## Purpose

Permite al OPERARIO ver la cola de incidencias ordenada por gravedad y antigüedad para saber qué reparar primero.

## Requirements

### Requirement: E4.R8 Solo el OPERARIO ve la cola
`GET /api/incidencias?usuarioId=…` SHALL responder solo al `OPERARIO`; a cualquier otro rol (USUARIO o GESTOR) SHALL responder 409 `ROL_NO_AUTORIZADO`. El parámetro `estado` filtra por `ABIERTA`, `EN_REPARACION` o `RESUELTA`.

#### Scenario: CA1 Un USUARIO no ve la cola
- **GIVEN** el reloj en martes 1-dic-2026, 09:10
- **WHEN** u1 consulta GET /incidencias?usuarioId=u1
- **THEN** responde 409 con { code: "ROL_NO_AUTORIZADO" }

#### Scenario: CA2 Un GESTOR no ve la cola de incidencias del operario
- **GIVEN** el reloj en martes 1-dic-2026, 09:10
- **WHEN** u5 consulta GET /incidencias?usuarioId=u5
- **THEN** responde 409 con { code: "ROL_NO_AUTORIZADO" }

#### Scenario: CA3 El OPERARIO filtra la cola por estado
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 la incidencia de B-060 ABIERTA (semilla), una incidencia de B-004 EN_REPARACION y otra de B-005 RESUELTA (preparadas en el test)
- **WHEN** u4 consulta GET /incidencias?estado=ABIERTA&usuarioId=u4
- **THEN** responde 200 con solo la incidencia de B-060

### Requirement: E4.R10 Orden de la cola
La cola SHALL ordenarse por gravedad (`GRAVE` primero) y, a igual gravedad, por antigüedad (`creadaEn` ascendente, la más antigua primero).

#### Scenario: CA4 La cola ordena primero las GRAVE y luego por antigüedad
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, la incidencia GRAVE de B-060 ABIERTA (semilla, 29-nov-2026), una LUCES de B-004 creada hoy a las 09:00 y una PINCHAZO de B-003 creada hoy a las 09:05, ambas ABIERTAS (preparadas en el test)
- **WHEN** u4 consulta GET /incidencias?estado=ABIERTA&usuarioId=u4
- **THEN** la cola es B-060, B-003, B-004
