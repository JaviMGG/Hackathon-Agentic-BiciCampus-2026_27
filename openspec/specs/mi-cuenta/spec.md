# mi-cuenta Specification

## Purpose

Permite al USUARIO ver su cuenta con el bloqueo, su fecha de fin y lo pagado hoy, para saber si puede sacar un vehículo y cuánto lleva gastado.

## Requirements

### Requirement: E3.R9 Mi cuenta
`GET /api/usuarios/:id/cuenta` SHALL devolver `bloqueo` (`{ hasta }` con la fecha de fin si hay un bloqueo activo, `null` si no) y `pagadoHoyCent` (suma de `importeCent`, sin recargo, de los préstamos con `fin` en el día natural de Europe/Madrid).

#### Scenario: CA1 Con bloqueo activo, Mi cuenta muestra la fecha de fin
- **GIVEN** el reloj en miércoles 25-nov-2026, 09:10 y u3 con dos préstamos excedidos devueltos el 2-nov y el 20-nov a las 10:00
- **WHEN** u3 consulta GET /usuarios/u3/cuenta
- **THEN** la cuenta muestra el bloqueo con fecha de fin 27-nov-2026 a las 10:00 (hora de Madrid)

#### Scenario: CA2 Sin bloqueo, Mi cuenta no muestra fecha de fin
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 sin excesos
- **WHEN** u1 consulta GET /usuarios/u1/cuenta
- **THEN** la cuenta no muestra bloqueo ni fecha de fin

#### Scenario: CA3 Mi cuenta muestra el total pagado hoy
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 con un préstamo finalizado hoy con importeCent 500 y recargoCent 500, y otro finalizado ayer con importeCent 300
- **WHEN** u1 consulta GET /usuarios/u1/cuenta
- **THEN** la cuenta muestra un total pagado hoy de 500 céntimos (5,00 €): solo el importe de hoy, sin el recargo, que no cuenta para el tope diario

### Requirement: E3.R8 Solo el titular
Solo el propio usuario SHALL consultar su cuenta; otro usuario recibe 409 `NO_ES_TITULAR`.

#### Scenario: CA4 Consultar la cuenta de otro usuario se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, u2 autenticado
- **WHEN** u2 pide GET /usuarios/u1/cuenta
- **THEN** responde 409 con { code: "NO_ES_TITULAR" }
