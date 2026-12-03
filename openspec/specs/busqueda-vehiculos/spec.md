# busqueda-vehiculos Specification

## Purpose

Permite al USUARIO buscar vehículos por tipo, estación, disponibilidad, estado y batería mínima, con filtros combinables, para encontrar el que le sirve.

## Requirements

### Requirement: E1.R5 Filtros combinables con Y
El sistema SHALL aceptar en `GET /api/vehiculos` los filtros `tipo`, `estacionId` y `soloDisponibles` y devolver solo los vehículos que cumplan todos los indicados. Sin `soloDisponibles` se incluyen también los no disponibles.

#### Scenario: CA5 Filtros combinados con Y
- **GIVEN** la semilla de E1, donde B-060 está AVERIADO en ST-08
- **WHEN** un USUARIO consulta GET /vehiculos?tipo=BICI&estacionId=ST-08&soloDisponibles=true
- **THEN** la respuesta contiene B-056 a B-059 y no contiene B-060

#### Scenario: CA6 Sin soloDisponibles aparecen también los no disponibles
- **GIVEN** la semilla de E1, donde B-060 está AVERIADO en ST-08
- **WHEN** un USUARIO consulta GET /vehiculos?tipo=BICI&estacionId=ST-08
- **THEN** la respuesta contiene B-056 a B-060 (5 bicis)

### Requirement: E1.R5 Batería mínima
El filtro `bateriaMin` (0–100) SHALL devolver solo patinetes con batería igual o superior al valor; las bicis no tienen batería y quedan fuera.

#### Scenario: CA1 Patinetes con batería mínima 20 %
- **GIVEN** la semilla de E1
- **WHEN** un USUARIO consulta GET /vehiculos?tipo=PATINETE&bateriaMin=20
- **THEN** la respuesta contiene P-001 a P-017 (17 patinetes) y no contiene P-018, P-019 ni P-020

#### Scenario: CA2 Justo por debajo del límite se excluye P-017
- **GIVEN** la semilla de E1
- **WHEN** un USUARIO consulta GET /vehiculos?tipo=PATINETE&bateriaMin=21
- **THEN** la respuesta contiene P-001 a P-016 (16 patinetes) y no contiene P-017

#### Scenario: CA3 Bicis con batería mínima no devuelve nada
- **GIVEN** la semilla de E1 (las bicis no tienen batería)
- **WHEN** un USUARIO consulta GET /vehiculos?tipo=BICI&bateriaMin=50
- **THEN** la lista está vacía

#### Scenario: CA4 Sin tipo, bateriaMin solo devuelve patinetes
- **GIVEN** la semilla de E1
- **WHEN** un USUARIO consulta GET /vehiculos?bateriaMin=50
- **THEN** la respuesta contiene P-001 a P-013 y ninguna bici

### Requirement: E1.R6 Batería baja en la búsqueda
El sistema SHALL mostrar un patinete con batería inferior al 20 % con `reservable = false` y la marca "batería baja".

#### Scenario: CA7 Patinete con batería baja en la búsqueda
- **GIVEN** la semilla de E1 (P-018 con batería 19 % en ST-07)
- **WHEN** un USUARIO consulta GET /vehiculos?tipo=PATINETE&estacionId=ST-07
- **THEN** la respuesta contiene P-018 con reservable = false y la marca "batería baja"

### Requirement: E1.R1 Vehículos de estaciones inactivas
El sistema SHALL ocultar los vehículos que pertenecen a una estación inactiva.

#### Scenario: CA8 Vehículos de una estación inactiva no se muestran
- **GIVEN** la semilla de E1 y un vehículo preparado en ST-09 (inactiva)
- **WHEN** un USUARIO consulta GET /vehiculos?estacionId=ST-09
- **THEN** la lista está vacía

### Requirement: E1.R7 Vehículos ordenados por id
El sistema SHALL devolver los vehículos ordenados por id.

#### Scenario: CA9 Vehículos ordenados por id
- **GIVEN** la semilla de E1
- **WHEN** un USUARIO consulta GET /vehiculos?tipo=PATINETE
- **THEN** la respuesta va ordenada por id: P-001 a P-020

### Requirement: CR1.C8 Vehículos fuera de estación en el catálogo
El catálogo SHALL mostrar los vehículos `FUERA_DE_ESTACION` con su zona y admitir el filtro `estado`. Un vehículo `FUERA_DE_ESTACION` no cuenta como disponible (CR1.C4).

#### Scenario: CA10 El catálogo muestra un patinete FUERA_DE_ESTACION con su zona
- **GIVEN** la semilla de E1 y que P-017 está FUERA_DE_ESTACION en Z-01
- **WHEN** un USUARIO consulta GET /vehiculos?tipo=PATINETE&estado=FUERA_DE_ESTACION
- **THEN** la respuesta contiene P-017 con su zona Z-01

#### Scenario: CA11 Un vehículo FUERA_DE_ESTACION no aparece como disponible
- **GIVEN** la semilla de E1 y que P-017 está FUERA_DE_ESTACION en Z-01
- **WHEN** un USUARIO consulta GET /vehiculos?tipo=PATINETE&estado=DISPONIBLE
- **THEN** la respuesta no contiene P-017

### Requirement: ADR-009 Parámetros de filtro inválidos
El sistema SHALL responder 422 con cuerpo `{ code: "PETICION_INVALIDA", message }` (ADR-004, ADR-009) cuando algún filtro de `GET /api/vehiculos` no es válido: `tipo` distinto de BICI/PATINETE, `estado` desconocido, `soloDisponibles` distinto de true/false, `bateriaMin` que no sea un entero de 0 a 100 o `estacionId` con formato no válido.

#### Scenario: CA12 Filtros inválidos devuelven 422 PETICION_INVALIDA
- **GIVEN** la semilla de E1
- **WHEN** un USUARIO consulta GET /vehiculos?tipo=PATINETE&bateriaMin=150 o GET /vehiculos?tipo=COCHE
- **THEN** la respuesta es 422 con cuerpo `{ code: "PETICION_INVALIDA", message }`
