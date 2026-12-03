# resolver-incidencia Specification

## Purpose

Al marcar una incidencia como RESUELTA el vehículo vuelve a estar disponible en su estación cuando ya no quedan averías graves, y la batería se recarga al resolver una incidencia de batería.

## Requirements

### Requirement: E4.R11 Efectos de resolver una incidencia
Al pasar una incidencia a `RESUELTA` (`PATCH /api/incidencias/:id`), el sistema SHALL guardar `resueltaEn` con el reloj. Si el vehículo está `AVERIADO` y no quedan incidencias `GRAVE` sin resolver, SHALL volver a `DISPONIBLE` en su estación. Si la incidencia es de tipo `BATERIA`, la batería del patinete SHALL pasar a 100 %. Un vehículo que no está `AVERIADO` no cambia de estado.

#### Scenario: CA1 Resolver la última GRAVE devuelve el vehículo a DISPONIBLE en su estación
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, B-060 AVERIADO en ST-08 y su incidencia GRAVE EN_REPARACION
- **WHEN** u4 pasa la incidencia a RESUELTA (PATCH /incidencias/:id con { usuarioId: u4, estado: RESUELTA })
- **THEN** responde 200, la incidencia queda RESUELTA con resueltaEn 1-dic-2026 09:10 y B-060 queda DISPONIBLE en ST-08

#### Scenario: CA2 Resolver una GRAVE mientras queda otra GRAVE sin resolver mantiene el vehículo AVERIADO
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, B-060 AVERIADO, su incidencia de FRENOS EN_REPARACION y una segunda incidencia GRAVE de B-060 de PINCHAZO ABIERTA (preparada en el test)
- **WHEN** u4 pasa a RESUELTA la incidencia de FRENOS
- **THEN** responde 200, la incidencia de FRENOS queda RESUELTA y B-060 sigue AVERIADO

#### Scenario: CA3 Resolver una incidencia de tipo BATERIA pone la batería del patinete al 100 %
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y el patinete P-017 DISPONIBLE con batería 20 % y una incidencia BATERIA EN_REPARACION (preparada en el test)
- **WHEN** u4 pasa la incidencia a RESUELTA
- **THEN** responde 200 y la batería de P-017 pasa de 20 % a 100 %

#### Scenario: CA4 Resolver una incidencia LEVE no cambia un vehículo que no está AVERIADO
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la bici B-004 DISPONIBLE con una incidencia LUCES EN_REPARACION (preparada en el test)
- **WHEN** u4 pasa la incidencia a RESUELTA
- **THEN** responde 200 y B-004 sigue DISPONIBLE en su estación
