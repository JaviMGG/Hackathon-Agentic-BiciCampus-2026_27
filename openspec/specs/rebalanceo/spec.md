# rebalanceo Specification

## Purpose

Permite al OPERARIO disponer de una cola de tareas fiable: el proceso de rebalanceo se ejecuta en horario con el reloj inyectado, no duplica tareas abiertas y cancela las PENDIENTE obsoletas.

## Requirements

### Requirement: CR2.W1 Horario de ejecución
El proceso de rebalanceo (`POST /api/rebalanceo`) SHALL ejecutarse solo entre 07:00 y 22:00 (Europe/Madrid, ambos incluidos) y evaluar únicamente las estaciones activas. Fuera de horario SHALL responder 200 sin crear ni cancelar tareas.

#### Scenario: CA1 El proceso se ejecuta dentro de horario
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 (hora Europe/Madrid) y ST-07 (capacidad 12) con 2 reservables
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** se evalúan las estaciones activas y existe una tarea REPONER para ST-07

#### Scenario: CA2 A las 06:59 no se ejecuta (valor límite)
- **GIVEN** el reloj en martes 1-dic-2026, 06:59 y ST-07 con 2 reservables
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** no se crea ninguna tarea

#### Scenario: CA3 A las 07:00 sí se ejecuta (valor límite)
- **GIVEN** el reloj en martes 1-dic-2026, 07:00 y ST-07 con 2 reservables
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** existe una tarea REPONER para ST-07

#### Scenario: CA12 A las 22:00 sí se ejecuta (valor límite)
- **GIVEN** el reloj en martes 1-dic-2026, 22:00 y ST-07 con 2 reservables
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** existe una tarea REPONER para ST-07

#### Scenario: CA4 A las 22:01 no se ejecuta
- **GIVEN** el reloj en martes 1-dic-2026, 22:01 y ST-07 con 2 reservables
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** no se crea ninguna tarea

#### Scenario: CA5 Una estación inactiva no se evalúa
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y la estación ST-09 inactiva con 0 reservables
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** no se crea ninguna tarea para ST-09

### Requirement: CR2.W5 Idempotencia
El proceso SHALL NOT crear una tarea si ya existe otra abierta (`PENDIENTE` o `ASIGNADA`) del mismo tipo para la misma estación o el mismo vehículo. Una tarea `HECHA` no impide crear una nueva.

#### Scenario: CA6 Dos ejecuciones seguidas no duplican tareas
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y ST-07 con 2 reservables
- **WHEN** se ejecuta el proceso de rebalanceo dos veces seguidas
- **THEN** hay exactamente una tarea REPONER para ST-07 y ninguna combinación de tipo, estación y vehículo tiene más de una tarea abierta

#### Scenario: CA7 Una tarea ASIGNADA también impide duplicar
- **GIVEN** una tarea REPONER de ST-07 en estado ASIGNADA y ST-07 con 2 reservables
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** no se crea otra tarea REPONER para ST-07

#### Scenario: CA8 Con la anterior HECHA se puede crear una nueva
- **GIVEN** una tarea REPONER de ST-07 en estado HECHA y ST-07 con 2 reservables
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** se crea una nueva tarea REPONER PENDIENTE para ST-07

### Requirement: CR2.W10 Cancelación de tareas obsoletas
Si al volver a ejecutar el proceso la condición de una tarea `PENDIENTE` ya no se cumple, SHALL pasar a `CANCELADA`. Las tareas `ASIGNADA` SHALL NOT tocarse.

#### Scenario: CA9 Una tarea PENDIENTE sin condición pasa a CANCELADA
- **GIVEN** una tarea REPONER PENDIENTE de ST-07 y ST-07 con 4 reservables (4 ≥ 25 % × 12 = 3, la condición ya no se cumple)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** la tarea pasa a CANCELADA

#### Scenario: CA10 Una tarea ASIGNADA no se toca
- **GIVEN** una tarea REPONER ASIGNADA de ST-07 y ST-07 con 4 reservables (por encima del 25 %)
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** la tarea sigue ASIGNADA

#### Scenario: CA11 Si la condición sigue, la tarea PENDIENTE se mantiene
- **GIVEN** una tarea REPONER PENDIENTE de ST-07 y ST-07 con 2 reservables
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** la tarea sigue PENDIENTE
