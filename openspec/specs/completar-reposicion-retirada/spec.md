# completar-reposicion-retirada Specification

## Purpose

Permite al OPERARIO completar una tarea REPONER o RETIRAR indicando los vehículos movidos, para equilibrar las estaciones.

## Requirements

### Requirement: CR2.W8 Completar REPONER y RETIRAR
El OPERARIO SHALL poder completar una tarea `ASIGNADA` mediante `POST /api/tareas/:id/completar`. En `REPONER` (`{ origenId, vehiculoIds[] }`) los vehículos `DISPONIBLE` pasan de la estación de origen a la de la tarea; en `RETIRAR` (`{ destinoId, vehiculoIds[] }`) pasan de la estación de la tarea al destino. La tarea pasa a `HECHA` con `hechaEn` igual al reloj. Un vehículo no `DISPONIBLE` se rechaza con 409 `VEHICULO_NO_DISPONIBLE`. Si fallan varias reglas, se devuelve la primera de la tabla: `VEHICULOS_INSUFICIENTES`, `VEHICULO_NO_DISPONIBLE`, `ESTACION_LLENA`.

#### Scenario: CA1 Completar REPONER con 4 bicis de ST-01
- **GIVEN** una tarea REPONER ASIGNADA a u4 de ST-07 (2 vehículos presentes) y las bicis B-001 a B-004 DISPONIBLE en ST-01, con el reloj en martes 1-dic-2026, 10:00
- **WHEN** u4 completa la tarea con { origenId: "ST-01", vehiculoIds: [B-001, B-002, B-003, B-004] }
- **THEN** la tarea pasa a HECHA con hechaEn 10:00, ST-07 pasa a tener 6 vehículos y ST-01 a 6 bicis

#### Scenario: CA2 Completar RETIRAR mueve los vehículos fuera
- **GIVEN** una tarea RETIRAR ASIGNADA a u4 de ST-02 y las bicis B-011, B-012 y B-013 DISPONIBLE en ST-02 y ST-07 con 2 vehículos presentes (docks libres)
- **WHEN** u4 completa la tarea con { destinoId: "ST-07", vehiculoIds: [B-011, B-012, B-013] }
- **THEN** la tarea pasa a HECHA, ST-02 pierde 3 vehículos y ST-07 los gana

#### Scenario: CA6 Un vehículo no DISPONIBLE se rechaza
- **GIVEN** una tarea REPONER ASIGNADA a u4 de ST-07 y la bici B-001 RESERVADO en ST-01
- **WHEN** u4 la completa con { origenId: "ST-01", vehiculoIds: [B-001] }
- **THEN** responde 409 con { code: "VEHICULO_NO_DISPONIBLE" }, ST-07 no cambia y la tarea sigue ASIGNADA

#### Scenario: CA8 Si fallan varias, se devuelve la primera de la tabla
- **GIVEN** una tarea REPONER ASIGNADA de ST-07 con 11 vehículos presentes y las bicis B-001 (DISPONIBLE) y B-002 (RESERVADO) en ST-01
- **WHEN** u4 la completa con { origenId: "ST-01", vehiculoIds: [B-001, B-002] }
- **THEN** responde 409 con { code: "VEHICULO_NO_DISPONIBLE" } (aunque también faltarían docks: 11 + 2 > 12) y la tarea sigue ASIGNADA

### Requirement: CR2.W9 Vehículos y docks en REPONER y RETIRAR
En `REPONER` y `RETIRAR` SHALL hacer falta al menos 1 vehículo (422 `VEHICULOS_INSUFICIENTES`), los vehículos SHALL estar en la estación de origen (409 `VEHICULO_NO_DISPONIBLE`) y la estación de destino SHALL tener docks libres para todos (409 `ESTACION_LLENA`). Ante un error la tarea sigue `ASIGNADA`.

#### Scenario: CA3 Destino sin docks suficientes
- **GIVEN** una tarea REPONER ASIGNADA a u4 de ST-07 con 11 vehículos presentes
- **WHEN** u4 la completa con { origenId: "ST-01", vehiculoIds: [B-001, B-002] }, ambas DISPONIBLE
- **THEN** responde 409 con { code: "ESTACION_LLENA" } (11 + 2 > 12) y la tarea sigue ASIGNADA

#### Scenario: CA4 Con docks libres justos para todos se acepta (valor límite)
- **GIVEN** una tarea REPONER ASIGNADA a u4 de ST-07 con 11 vehículos presentes
- **WHEN** u4 la completa con { origenId: "ST-01", vehiculoIds: [B-001] }, DISPONIBLE
- **THEN** la tarea pasa a HECHA y ST-07 tiene 12 vehículos

#### Scenario: CA5 Hace falta al menos 1 vehículo
- **GIVEN** una tarea REPONER ASIGNADA a u4 de ST-07
- **WHEN** u4 la completa con { origenId: "ST-01", vehiculoIds: [] }
- **THEN** responde 422 con { code: "VEHICULOS_INSUFICIENTES" } y la tarea sigue ASIGNADA

#### Scenario: CA7 Un vehículo que no está en la estación de origen se rechaza
- **GIVEN** una tarea REPONER ASIGNADA a u4 de ST-07 y la bici B-011 DISPONIBLE en ST-02
- **WHEN** u4 la completa con { origenId: "ST-01", vehiculoIds: [B-011] }
- **THEN** responde 409 con { code: "VEHICULO_NO_DISPONIBLE" } y la tarea sigue ASIGNADA

#### Scenario: CA9 Completar un RETIRAR hacia una estación llena se rechaza
- **GIVEN** una tarea RETIRAR ASIGNADA a u4 de ST-02, la bici B-011 DISPONIBLE en ST-02 y ST-07 con 12 vehículos de 12 de capacidad
- **WHEN** u4 la completa con { destinoId: "ST-07", vehiculoIds: [B-011] }
- **THEN** responde 409 con { code: "ESTACION_LLENA" } y la tarea sigue ASIGNADA
