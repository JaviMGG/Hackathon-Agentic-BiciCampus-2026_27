# Spec Delta

## Purpose

Añade al importe del viaje (US-12) el recargo de la devolución libre de CR1.

## ADDED Requirements

### Requirement: CR1.C5 Recargo de devolución libre
El sistema SHALL añadir 100 céntimos de recargo (`recargoCent`) a una devolución libre (con zona, solo patinetes) y sumarlos al total: `totalCent = importeCent + recargoCent`. El recargo SHALL no descontarse con el bono y no contar para el tope diario de 6,00 € de E3 R3.

#### Scenario: CA14 Devolución libre sin bono añade 1,00 € de recargo
- **GIVEN** el reloj en martes 1-dic-2026, 09:50 y un préstamo del patinete P-017 de 10 min (2,00 €), sin bono, que se devuelve en la zona libre Z-01
- **WHEN** se calcula el cobro
- **THEN** `importeCent` 200, `recargoCent` 100 y `totalCent` 300

#### Scenario: CA15 El recargo no se descuenta con el bono
- **GIVEN** u2 con BONO_PLUS vigente y un préstamo de patinete de 10 min que se devuelve en la zona libre Z-03
- **WHEN** se calcula el cobro
- **THEN** `importeCent` 100 (50 % de 200), `recargoCent` 100 y `totalCent` 200

#### Scenario: CA16 El recargo se cobra aunque el tope diario esté alcanzado
- **GIVEN** u1 ya pagó 6,00 € hoy y un préstamo de patinete de 10 min que se devuelve en la zona libre Z-01
- **WHEN** se calcula el cobro
- **THEN** `importeCent` 0, `recargoCent` 100 y `totalCent` 100

#### Scenario: CA17 El recargo no cuenta para el tope diario
- **GIVEN** u1 ya pagó 5,00 € hoy y un préstamo de patinete de 10 min que se devuelve en la zona libre Z-01
- **WHEN** se calcula el cobro
- **THEN** `importeCent` 100 (lo que falta para 6,00 €), `recargoCent` 100 y `totalCent` 200
