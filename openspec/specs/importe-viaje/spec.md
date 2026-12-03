# importe-viaje Specification

## Purpose

Calcula el importe de un préstamo cuando se devuelve el vehículo, según la tarifa por tipo de vehículo, el bono vigente al inicio del préstamo y el tope diario de 6,00 €. Es la base de los cobros de E3 y de los ingresos del panel de E4.

## Requirements

### Requirement: E3.R1 Importe según tarifa al devolver
Al devolver un vehículo, el sistema SHALL calcular `importeCent` del préstamo con la tarifa por tipo de vehículo de E3 sobre los minutos facturables de E2. Una bici tiene 30 minutos gratis y después 50 céntimos por cada bloque de 15 minutos o fracción. Un patinete cobra 50 céntimos de desbloqueo más 15 céntimos por minuto.

#### Scenario: CA1 Bici de 30 minutos no paga
- **GIVEN** el reloj en martes 1-dic-2026 a las 09:10, u1 sin bono y un préstamo de la bici B-001 que dura 30 min
- **WHEN** u1 devuelve B-001
- **THEN** el préstamo queda con `importeCent` 0, `recargoCent` 0 y `totalCent` 0

#### Scenario: CA2 Bici de 30 min 01 s cobra el primer bloque
- **GIVEN** el reloj en martes 1-dic-2026 a las 09:10, u1 sin bono y un préstamo de la bici B-001 que dura 30 min 01 s
- **WHEN** u1 devuelve B-001
- **THEN** el préstamo queda con `importeCent` 50 (minutos facturables = 31)

#### Scenario: CA3 Bici de 31 minutos cobra 0,50 €
- **GIVEN** el reloj en martes 1-dic-2026 a las 09:10, u1 sin bono y un préstamo de la bici B-001 que dura 31 min
- **WHEN** u1 devuelve B-001
- **THEN** el préstamo queda con `importeCent` 50

#### Scenario: CA4 Bici de 46 minutos cobra dos bloques
- **GIVEN** el reloj en martes 1-dic-2026 a las 09:10, u1 sin bono y un préstamo de la bici B-001 que dura 46 min
- **WHEN** u1 devuelve B-001
- **THEN** el préstamo queda con `importeCent` 100

#### Scenario: CA5 Patinete de 10 minutos cobra desbloqueo y minutos
- **GIVEN** el reloj en martes 1-dic-2026 a las 09:10, u1 sin bono y un préstamo del patinete P-017 que dura 10 min
- **WHEN** u1 devuelve P-017
- **THEN** el préstamo queda con `importeCent` 200 (50 + 15 × 10)

### Requirement: E3.R2 Ventajas del bono vigente en la tarifa
Con un bono vigente al inicio, el sistema SHALL dar 60 minutos gratis en bici con `BONO_BASICO` o `BONO_PLUS`, y con `BONO_PLUS` un 50 % de descuento sobre el importe del patinete, redondeado al céntimo con `.5` hacia arriba. Sin bono vigente no hay ventaja.

#### Scenario: CA6 BONO_PLUS vigente al inicio da 60 minutos gratis en bici
- **GIVEN** el reloj en martes 1-dic-2026 a las 09:10, u2 con `BONO_PLUS` del 15-nov al 14-dic y un préstamo de la bici B-001 que dura 90 min
- **WHEN** u2 devuelve B-001
- **THEN** el préstamo queda con `importeCent` 100 y `bonoAplicado` PLUS

#### Scenario: CA7 BONO_PLUS descuenta el 50 % en patinete
- **GIVEN** el reloj en martes 1-dic-2026 a las 09:10, u2 con `BONO_PLUS` del 15-nov al 14-dic y un préstamo del patinete P-017 que dura 10 min
- **WHEN** u2 devuelve P-017
- **THEN** el préstamo queda con `importeCent` 100 (200 × 50 %) y `bonoAplicado` PLUS

### Requirement: E3.R2 Bono vigente al inicio del préstamo
El sistema SHALL aplicar el bono vigente en el instante de inicio del préstamo, no el vigente en el momento de la devolución. Un bono vigente cubre desde `desde` hasta `hasta`, ambos incluidos.

#### Scenario: CA8 Bono caducado no se aplica
- **GIVEN** el reloj en martes 1-dic-2026 a las 09:10, u3 con `BONO_BASICO` del 1 al 30-nov y un préstamo de la bici B-001 que dura 60 min
- **WHEN** u3 devuelve B-001
- **THEN** el préstamo queda con `importeCent` 100 y `bonoAplicado` nulo

#### Scenario: CA9 El bono vigente al inicio se aplica aunque caduque antes de la devolución
- **GIVEN** u2 con `BONO_PLUS` hasta el 14-dic incluido y un préstamo de la bici B-001 iniciado el 14-dic a las 23:30
- **WHEN** u2 devuelve B-001 el 15-dic a las 00:45 (75 min)
- **THEN** el préstamo queda con `importeCent` 50 y `bonoAplicado` PLUS (sin bono serían 150)

### Requirement: E3.R3 Tope diario de 6,00 €
El sistema SHALL limitar lo que un usuario paga en tarifas a 600 céntimos por día natural. El importe del viaje se reduce hasta lo que falte para el tope. El día que cuenta es el de la devolución. Los pagos de otros días no cuentan, y el recargo por exceso no cuenta para el tope (lo cubre US-13).

#### Scenario: CA10 El importe se limita a lo que falta para 6,00 €
- **GIVEN** el reloj en martes 1-dic-2026 a las 09:10, u1 ya pagó 5,00 € hoy y un préstamo del patinete P-017 que dura 10 min (2,00 €)
- **WHEN** u1 devuelve P-017
- **THEN** el préstamo queda con `importeCent` 100

#### Scenario: CA11 Con el tope diario ya alcanzado el viaje cobra 0 €
- **GIVEN** el reloj en martes 1-dic-2026 a las 09:10, u1 ya pagó 6,00 € hoy y un préstamo del patinete P-017 que dura 10 min
- **WHEN** u1 devuelve P-017
- **THEN** el préstamo queda con `importeCent` 0

#### Scenario: CA12 El tope se cuenta por el día de la devolución
- **GIVEN** u1 ya pagó 6,00 € el 30-nov y un préstamo de la bici B-001 iniciado el 30-nov a las 23:30
- **WHEN** u1 devuelve B-001 el 1-dic a las 00:40 (70 min)
- **THEN** el préstamo queda con `importeCent` 150 (los pagos del 30-nov no cuentan)

#### Scenario: CA13 Los pagos del mismo día de la devolución sí cuentan (derivado de E3 R3, sin ejemplo en la épica)
- **GIVEN** u1 tiene cobros de 5,00 € a las 08:00 del 1-dic y de 6,00 € el 30-nov a las 18:00
- **WHEN** se calcula lo pagado en el día de devolución 1-dic a las 09:00
- **THEN** el total es 500 céntimos (solo el cobro del 1-dic)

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
