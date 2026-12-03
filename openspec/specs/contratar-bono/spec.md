# contratar-bono Specification

## Purpose

Permite al USUARIO contratar un bono BASICO o PLUS con fecha de inicio para tener ventajas de tarifa durante 30 días.

## Requirements

### Requirement: E3.R6 Contratar un bono
`POST /api/usuarios/:id/bonos` con `{ usuarioId, tipo, desde }` SHALL crear un bono de 30 días (`hasta = desde + 29 días`) y responder 201 con `{ bono }`. Si `desde` es anterior a hoy (Europe/Madrid), SHALL responder 422 `FECHA_NO_PERMITIDA` y no crear nada.

#### Scenario: CA1 Contratar BONO_PLUS desde hoy crea un bono de 30 días
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 sin bono
- **WHEN** u1 contrata POST /usuarios/u1/bonos con { usuarioId: u1, tipo: PLUS, desde: 2026-12-01 }
- **THEN** responde 201 con un bono de tipo PLUS, desde 2026-12-01 y hasta 2026-12-30

#### Scenario: CA2 Una fecha de inicio anterior a hoy se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 sin bono
- **WHEN** u1 contrata POST /usuarios/u1/bonos con { usuarioId: u1, tipo: PLUS, desde: 2026-11-30 }
- **THEN** responde 422 con { code: "FECHA_NO_PERMITIDA" } y no se crea ningún bono

### Requirement: E3.R7 Sin bonos solapados
No SHALL poder contratarse un bono cuyo periodo solape con otro del usuario (extremos incluidos); responde 409 `BONO_YA_ACTIVO`.

#### Scenario: CA3 Contratar un bono solapado con el vigente se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u2 con BONO_PLUS del 15-nov al 14-dic
- **WHEN** u2 contrata POST /usuarios/u2/bonos con { usuarioId: u2, tipo: BASICO, desde: 2026-12-10 }
- **THEN** responde 409 con { code: "BONO_YA_ACTIVO" } y no se crea ningún bono

#### Scenario: CA4 Un bono que empieza el día siguiente al fin del vigente no solapa (valor límite)
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u2 con BONO_PLUS del 15-nov al 14-dic
- **WHEN** u2 contrata POST /usuarios/u2/bonos con { usuarioId: u2, tipo: BASICO, desde: 2026-12-15 }
- **THEN** responde 201 con un bono de tipo BASICO, desde 2026-12-15 y hasta 2027-01-13

### Requirement: E3.R8 Solo el titular
Solo el propio usuario SHALL contratar su bono; otro usuario recibe 409 `NO_ES_TITULAR`. Si fallan varias reglas, se devuelve la primera de la tabla de la épica (R6, R7, R8).

#### Scenario: CA5 Contratar un bono para otro usuario se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, u2 autenticado y u1 sin bono
- **WHEN** u2 contrata POST /usuarios/u1/bonos con { usuarioId: u2, tipo: PLUS, desde: 2026-12-01 }
- **THEN** responde 409 con { code: "NO_ES_TITULAR" } y no se crea ningún bono

#### Scenario: CA6 Si fallan varias reglas, se devuelve la primera de la tabla
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, u2 autenticado y u1 sin bono
- **WHEN** u2 contrata POST /usuarios/u1/bonos con { usuarioId: u2, tipo: PLUS, desde: 2026-11-30 }
- **THEN** responde 422 con { code: "FECHA_NO_PERMITIDA" } y no se crea ningún bono
