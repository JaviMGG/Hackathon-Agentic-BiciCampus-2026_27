# devolucion-libre Specification

## Purpose

Permite al USUARIO devolver un patinete en una zona libre autorizada, con recargo y con un máximo de tres devoluciones libres cada siete días.

## Requirements

### Requirement: CR1.C2 Devolución libre solo para patinetes
El sistema SHALL aceptar `{ zonaId }` en lugar de `{ estacionId }` al devolver, y SHALL rechazar con 422 `DEVOLUCION_LIBRE_NO_PERMITIDA` la devolución libre de una bici. SHALL rechazar con 422 `PETICION_INVALIDA` un cuerpo que indique a la vez estación y zona, y con 404 `NO_ENCONTRADO` una zona que no existe. El préstamo no cambia.

#### Scenario: CA3 Una bici no puede devolverse en zona libre
- **GIVEN** el reloj en martes 1-dic-2026, 09:50 y u1 con B-001 EN_USO desde las 09:40
- **WHEN** u1 devuelve el préstamo con { zonaId: "Z-01" }
- **THEN** responde 422 con { code: "DEVOLUCION_LIBRE_NO_PERMITIDA" } y el préstamo sigue EN_CURSO

#### Scenario: CA13 Devolver en una zona que no existe devuelve 404
- **GIVEN** el reloj en martes 1-dic-2026, 09:50 y u1 con P-017 EN_USO desde las 09:40
- **WHEN** u1 devuelve el préstamo con { zonaId: "Z-99" }, que no existe
- **THEN** responde 404 con { code: "NO_ENCONTRADO" } y el préstamo sigue EN_CURSO

#### Scenario: CA14 Indicar a la vez estación y zona se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:50 y u1 con P-017 EN_USO desde las 09:40
- **WHEN** u1 devuelve el préstamo con { estacionId: "ST-05", zonaId: "Z-01" }
- **THEN** responde 422 con { code: "PETICION_INVALIDA" } y el préstamo sigue EN_CURSO

### Requirement: CR1.C3 Zona prohibida
El sistema SHALL rechazar con 409 `ZONA_PROHIBIDA` la devolución en una zona de tipo `PROHIBIDA`, y el préstamo SHALL seguir `EN_CURSO` y el vehículo `EN_USO`.

#### Scenario: CA2 Devolver en la zona peatonal se rechaza y el préstamo sigue en curso
- **GIVEN** el reloj en martes 1-dic-2026, 09:50, u1 con P-017 EN_USO desde las 09:40 y la zona Z-02 de tipo PROHIBIDA
- **WHEN** u1 devuelve el préstamo con { zonaId: "Z-02" }
- **THEN** responde 409 con { code: "ZONA_PROHIBIDA" }, el préstamo sigue EN_CURSO y P-017 sigue EN_USO

### Requirement: CR1.C4 Estado fuera de estación
Al devolver un patinete en una zona libre, el sistema SHALL finalizar el préstamo con su zona de destino, dejar el vehículo `FUERA_DE_ESTACION` en esa zona, sin estación ni dock, y rebajar la batería como en E2 R11.

#### Scenario: CA1 Devolución libre de P-017 en la Explanada del Ágora
- **GIVEN** el reloj en martes 1-dic-2026, 09:50, u1 con P-017 EN_USO desde las 09:40 y la zona Z-01 de tipo LIBRE
- **WHEN** u1 devuelve el préstamo con { zonaId: "Z-01" }
- **THEN** responde 200 con importeCent 200, recargoCent 100 y totalCent 300, la batería de P-017 queda en 17 %, el préstamo queda FINALIZADO y P-017 queda FUERA_DE_ESTACION en Z-01 sin ocupar dock

### Requirement: CR1.C5 Recargo de devolución libre
El sistema SHALL añadir 100 céntimos de recargo a la devolución libre, sin descontarlo con el bono y sin que cuente para el tope diario de 6,00 €.

#### Scenario: CA6 Un usuario con BONO_PLUS paga el recargo completo
- **GIVEN** el reloj en martes 1-dic-2026, 10:00, u2 con BONO_PLUS, sin devoluciones libres en los últimos 7 días, y un patinete EN_USO desde las 09:50 en la zona Z-03 de tipo LIBRE
- **WHEN** u2 devuelve el préstamo con { zonaId: "Z-03" }
- **THEN** responde 200 con importeCent 100 (50 % del bono sobre 200), recargoCent 100 y totalCent 200

#### Scenario: CA7 El recargo no cuenta para el tope diario
- **GIVEN** el reloj en martes 1-dic-2026, 09:50, u1 con un préstamo ya finalizado hoy con importeCent 500 y recargoCent 100 (una devolución libre) y P-017 EN_USO desde las 09:40
- **WHEN** u1 devuelve el préstamo con { zonaId: "Z-01" }
- **THEN** responde 200 con importeCent 100 (lo que falta para 6,00 €: los 100 de recargo previo no cuentan), recargoCent 100 y totalCent 200

### Requirement: CR1.C6 Máximo de devoluciones libres
El sistema SHALL rechazar con 409 `DEVOLUCION_LIBRE_BLOQUEADA` la devolución libre de un usuario que ya haya hecho tres en los últimos 7 días. Solo cuentan las devoluciones libres (con zona) con `fin` dentro de esos 7 días.

#### Scenario: CA8 La cuarta devolución libre en 7 días se rechaza
- **GIVEN** el reloj en martes 1-dic-2026, 09:50, u2 con 3 devoluciones libres en los últimos 7 días y un patinete EN_USO
- **WHEN** u2 devuelve el préstamo con { zonaId: "Z-01" }
- **THEN** responde 409 con { code: "DEVOLUCION_LIBRE_BLOQUEADA" } y el préstamo sigue EN_CURSO

#### Scenario: CA9 La tercera devolución libre en 7 días se acepta
- **GIVEN** el reloj en martes 1-dic-2026, 09:50, u2 con 2 devoluciones libres en los últimos 7 días y un patinete EN_USO
- **WHEN** u2 devuelve el préstamo con { zonaId: "Z-01" }
- **THEN** responde 200 y el préstamo queda FINALIZADO

#### Scenario: CA10 Una devolución libre de hace más de 7 días no cuenta
- **GIVEN** el reloj en martes 1-dic-2026, 09:50, u2 con 2 devoluciones libres en los últimos 7 días y una tercera el 23-nov (hace 8 días), y un patinete EN_USO
- **WHEN** u2 devuelve el préstamo con { zonaId: "Z-01" }
- **THEN** responde 200 y el préstamo queda FINALIZADO

#### Scenario: CA11 Las devoluciones en estación no cuentan para el máximo
- **GIVEN** el reloj en martes 1-dic-2026, 09:50, u2 con 3 devoluciones en estación (sin zona) en los últimos 7 días y un patinete EN_USO
- **WHEN** u2 devuelve el préstamo con { zonaId: "Z-01" }
- **THEN** responde 200 y el préstamo queda FINALIZADO

### Requirement: CR1 Orden de validación al devolver
Si fallan varias reglas a la vez, el sistema SHALL devolver la primera según el orden de CR1: `NO_ES_TITULAR`, `DEVOLUCION_LIBRE_NO_PERMITIDA`, zona inexistente, `ZONA_PROHIBIDA`, `DEVOLUCION_LIBRE_BLOQUEADA`.

#### Scenario: CA4 Si fallan la devolución libre no permitida y la zona prohibida
- **GIVEN** el reloj en martes 1-dic-2026, 09:50 y u1 con B-001 EN_USO desde las 09:40 (una bici, en zona PROHIBIDA Z-02)
- **WHEN** u1 devuelve el préstamo con { zonaId: "Z-02" }
- **THEN** responde 422 con { code: "DEVOLUCION_LIBRE_NO_PERMITIDA" }

#### Scenario: CA5 Si el devolvedor no es el titular falla antes que la regla de zona
- **GIVEN** el reloj en martes 1-dic-2026, 09:50 y u1 con P-017 EN_USO desde las 09:40
- **WHEN** u2 devuelve ese préstamo con { zonaId: "Z-02" }
- **THEN** responde 409 con { code: "NO_ES_TITULAR" }

#### Scenario: CA12 Si fallan la zona prohibida y el máximo se devuelve la zona
- **GIVEN** el reloj en martes 1-dic-2026, 09:50, u2 con 3 devoluciones libres en los últimos 7 días y un patinete EN_USO
- **WHEN** u2 devuelve el préstamo con { zonaId: "Z-02" }
- **THEN** responde 409 con { code: "ZONA_PROHIBIDA" }
