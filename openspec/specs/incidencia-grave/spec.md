# incidencia-grave Specification

## Purpose

Una incidencia GRAVE avería el vehículo aunque esté reservado o en uso, y el viaje del titular no se cobra, para que nadie saque un vehículo con fallos graves ni pague un viaje roto.

## Requirements

### Requirement: E4.R5 Efecto de la incidencia GRAVE en el vehículo
Una incidencia `GRAVE` SHALL dejar el vehículo `AVERIADO`. Si estaba `RESERVADO`, la reserva SHALL quedar `ANULADA`. Si estaba `EN_USO`, el préstamo sigue `EN_CURSO` y el vehículo `EN_USO`, y al devolverlo SHALL quedar `AVERIADO` en lugar de `DISPONIBLE` (en una estación) o de `FUERA_DE_ESTACION` (en una zona libre de CR1, donde se queda con su zona y sin estación).

#### Scenario: CA1 Una incidencia GRAVE deja el vehículo AVERIADO
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-003 DISPONIBLE
- **WHEN** u1 reporta PINCHAZO en B-003 con descripción "Rueda delantera pinchada"
- **THEN** responde 201 con gravedad GRAVE y B-003 pasa a AVERIADO

#### Scenario: CA2 Una incidencia GRAVE sobre un vehículo RESERVADO anula la reserva
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y B-002 RESERVADO por u1 con una reserva ACTIVA creada a las 09:05 (preparado en el test)
- **WHEN** u1 reporta FRENOS en B-002 con una descripción válida
- **THEN** responde 201, la reserva queda ANULADA y B-002 pasa a AVERIADO

#### Scenario: CA3 Una incidencia GRAVE sobre un vehículo EN_USO no lo cambia hasta la devolución
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 con B-006 EN_USO y un préstamo EN_CURSO iniciado a las 08:20 (preparado en el test)
- **WHEN** u1 reporta FRENOS en B-006 con descripción "Freno trasero sin respuesta"
- **THEN** responde 201, el préstamo sigue EN_CURSO y B-006 sigue EN_USO

### Requirement: E4.R7 Viaje no cobrado tras GRAVE del titular
Si el titular reporta una incidencia `GRAVE` mientras su préstamo está `EN_CURSO`, al devolverlo el viaje SHALL tener `importeCent` 0 y `recargoCent` 0. Una incidencia `LEVE`, o una `GRAVE` de otro usuario, SHALL NOT anular el cobro.

#### Scenario: CA4 Devolver tras una incidencia GRAVE del titular no cobra el viaje y deja el vehículo AVERIADO
- **GIVEN** el reloj en martes 1-dic-2026, 09:22, u1 con B-006 EN_USO desde las 08:20 (62 min, que sin incidencia costarían 150 céntimos) y la incidencia FRENOS de CA3 registrada
- **WHEN** u1 devuelve B-006 en ST-05
- **THEN** el viaje tiene importeCent 0 y recargoCent 0, y B-006 queda AVERIADO en ST-05

#### Scenario: CA5 Una incidencia LEVE del titular no anula el cobro del viaje
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 con B-006 EN_USO desde las 08:20 (préstamo EN_CURSO)
- **WHEN** u1 reporta LUCES en B-006 con una descripción válida y a las 09:22 devuelve B-006 en ST-05
- **THEN** el viaje se cobra según E3 con importeCent 150 y B-006 queda DISPONIBLE en ST-05

#### Scenario: CA6 Una incidencia GRAVE de un usuario que no es el titular no anula el cobro
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 con B-006 EN_USO desde las 08:20 (préstamo EN_CURSO)
- **WHEN** u2 reporta FRENOS en B-006 con una descripción válida y a las 09:22 u1 devuelve B-006 en ST-05
- **THEN** el viaje de u1 se cobra según E3 con importeCent 150 y B-006 queda AVERIADO en ST-05

#### Scenario: CA9 Devolver en zona libre tras una incidencia GRAVE del titular no cobra el viaje y deja el patinete AVERIADO en la zona
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y u1 con el patinete P-002 EN_USO desde las 09:00 (préstamo EN_CURSO, preparado en el test)
- **WHEN** u1 reporta FRENOS en P-002 con una descripción válida y a las 09:22 devuelve P-002 en la zona libre Z-01 (CR1)
- **THEN** responde 200, el viaje tiene importeCent 0 y recargoCent 0 (tampoco el recargo de devolución libre), y P-002 queda AVERIADO en Z-01: zona Z-01, sin estación, no FUERA_DE_ESTACION

### Requirement: E4.R7 Un vehículo AVERIADO no se reserva ni se desbloquea
Un vehículo `AVERIADO` SHALL NOT poder reservarse ni desbloquearse (E2 R2): responde 409 `VEHICULO_NO_DISPONIBLE`.

#### Scenario: CA7 Reservar un vehículo AVERIADO se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y B-003 en estado AVERIADO
- **WHEN** u2 reserva B-003
- **THEN** responde 409 con { code: "VEHICULO_NO_DISPONIBLE" }

#### Scenario: CA8 Desbloquear un vehículo AVERIADO se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y B-003 en estado AVERIADO
- **WHEN** u2 desbloquea B-003
- **THEN** responde 409 con { code: "VEHICULO_NO_DISPONIBLE" }
