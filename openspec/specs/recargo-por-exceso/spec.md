# recargo-por-exceso Specification

## Purpose

Al devolver un préstamo que supera las 4 h se marca excedido y se suma un recargo de 5,00 € que no cuenta para el tope diario.

## Requirements

### Requirement: E3.R4 Recargo por exceso
Si el préstamo supera las 4 h (`excedido`, E2 R12) el sistema SHALL sumar 500 céntimos de `recargoCent` después de aplicar el tope diario, sin que el recargo cuente para ese tope, y SHALL marcar el préstamo `excedido`. `totalCent` = `importeCent` + `recargoCent`. Un préstamo de exactamente 4 h 00 min NO está excedido.

#### Scenario: CA1 Préstamo de 4 h 20 min excedido suma 5,00 € de recargo
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, u1 sin bono y un préstamo de la bici B-001 que dura 4 h 20 min (excedido)
- **WHEN** u1 devuelve B-001 a las 13:30
- **THEN** el préstamo queda excedido con importeCent 600 (tope diario), recargoCent 500 y totalCent 1100

#### Scenario: CA2 Préstamo de exactamente 4 h 00 min no está excedido (valor límite)
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, u1 sin bono y un préstamo de la bici B-001 que dura 4 h 00 min
- **WHEN** u1 devuelve B-001 a las 13:10
- **THEN** el préstamo no queda excedido, con recargoCent 0, importeCent 600 y totalCent 600

#### Scenario: CA3 Préstamo de 4 h 01 min está excedido (valor límite)
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, u1 sin bono y un préstamo de la bici B-001 que dura 4 h 01 min
- **WHEN** u1 devuelve B-001 a las 13:11
- **THEN** el préstamo queda excedido con recargoCent 500, importeCent 600 y totalCent 1100

#### Scenario: CA4 El recargo no cuenta para el tope diario
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, u1 ya pagó 6,00 € hoy y un préstamo de la bici B-001 que dura 4 h 20 min (excedido)
- **WHEN** u1 devuelve B-001 a las 13:30
- **THEN** el préstamo queda excedido con importeCent 0, recargoCent 500 y totalCent 500
