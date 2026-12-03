# tareas-reposicion-retirada Specification

## Purpose

El proceso de rebalanceo crea tareas REPONER y RETIRAR con cantidad y prioridad calculadas, para que el OPERARIO atienda primero las estaciones vacías o llenas.

## Requirements

### Requirement: CR2.W2 Tarea REPONER
El proceso SHALL crear una tarea `REPONER` cuando los vehículos reservables de la estación sean menos del 25 % de su capacidad (comparación con el valor exacto), con `cantidad = ⌈50 % × capacidad⌉ − reservables`. Por CR2.W6 la prioridad SHALL ser `ALTA` si no hay ningún reservable y `MEDIA` en el resto.

#### Scenario: CA1 ST-07 con 2 reservables genera REPONER MEDIA
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y ST-07 (capacidad 12) con 2 reservables
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** se crea una tarea REPONER para ST-07 con cantidad 4 (⌈6⌉ − 2) y prioridad MEDIA

#### Scenario: CA2 ST-07 con 0 reservables genera REPONER ALTA
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y ST-07 con 0 reservables
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** se crea una tarea REPONER para ST-07 con cantidad 6 y prioridad ALTA

#### Scenario: CA3 Con 3 reservables de 12 (25 % exacto) no se crea tarea
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y ST-07 (capacidad 12) con 3 reservables
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** no se crea tarea REPONER para ST-07

#### Scenario: CA4 Comparación con el valor exacto: 3 reservables de 14 sí genera tarea
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y ST-02 (capacidad 14) con 3 reservables (25 % × 14 = 3,5)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** se crea una tarea REPONER para ST-02 con cantidad 4 (⌈7⌉ − 3)

#### Scenario: CA5 Con 4 reservables de 14 no se crea tarea
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y ST-02 (capacidad 14) con 4 reservables
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** no se crea tarea REPONER para ST-02

### Requirement: CR2.W3 Tarea RETIRAR
El proceso SHALL crear una tarea `RETIRAR` cuando `docksLibres` sea menos del 10 % de la capacidad (valor exacto), con `cantidad = ⌈25 % × capacidad⌉ − docksLibres`. Por CR2.W6 la prioridad SHALL ser `ALTA` si no hay ningún dock libre y `MEDIA` en el resto.

#### Scenario: CA6 ST-02 con 1 dock libre genera RETIRAR MEDIA
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y ST-02 (capacidad 14) con 13 vehículos presentes (1 dock libre)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** se crea una tarea RETIRAR para ST-02 con cantidad 3 (⌈3,5⌉ − 1) y prioridad MEDIA

#### Scenario: CA7 Sin ningún dock libre la prioridad es ALTA
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y ST-07 (capacidad 12) con 12 vehículos presentes (0 docks libres)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** se crea una tarea RETIRAR para ST-07 con cantidad 3 (⌈3⌉ − 0) y prioridad ALTA

#### Scenario: CA8 Con 2 docks libres de 14 no se crea tarea
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y ST-02 (capacidad 14) con 2 docks libres (12 vehículos presentes; 10 % × 14 = 1,4)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** no se crea tarea RETIRAR para ST-02

#### Scenario: CA9 Con docks libres igual al 10 % exacto no se crea tarea
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y una estación activa ST-20 de capacidad 20 con 18 vehículos presentes (2 docks libres = 10 % exacto)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** no se crea tarea RETIRAR para ST-20
