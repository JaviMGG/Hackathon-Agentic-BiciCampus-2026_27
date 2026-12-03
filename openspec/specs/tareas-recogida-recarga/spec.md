# tareas-recogida-recarga Specification

## Purpose

El proceso de rebalanceo crea tareas RECOGER y RECARGAR por vehículo para que el OPERARIO recupere los vehículos tirados y recargue los patinetes con poca batería.

## Requirements

### Requirement: CR2.W4 Tareas RECOGER y RECARGAR
El proceso SHALL crear una tarea `RECOGER` por cada vehículo `FUERA_DE_ESTACION` (con `estacionId` null) y una tarea `RECARGAR` por cada patinete `DISPONIBLE` en estación con batería inferior al 20 %. Por CR2.W6 ambas SHALL tener prioridad `BAJA`.

#### Scenario: CA1 Un vehículo FUERA_DE_ESTACION genera RECOGER BAJA
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y un patinete FUERA_DE_ESTACION en la zona Z-01
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** se crea una tarea RECOGER con vehiculoId de ese patinete, estacionId null y prioridad BAJA

#### Scenario: CA2 P-018 con 19 % genera RECARGAR BAJA
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y P-018 DISPONIBLE en estación con batería 19 %
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** se crea una tarea RECARGAR para P-018 con prioridad BAJA

#### Scenario: CA3 P-017 con 20 % no genera RECARGAR
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y P-017 DISPONIBLE en estación con batería 20 %
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** no se crea tarea RECARGAR para P-017

#### Scenario: CA4 Un patinete con batería baja que no está DISPONIBLE no genera RECARGAR
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y el patinete P-019 EN_USO con batería 10 %
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** no se crea tarea RECARGAR para ese patinete

#### Scenario: CA5 Una bici no genera RECARGAR
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y la bici B-001 DISPONIBLE con batería null
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** no se crea tarea RECARGAR para B-001

#### Scenario: CA6 Se crea una RECOGER por cada vehículo fuera de estación
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y dos vehículos FUERA_DE_ESTACION: el patinete P-001 en Z-01 y la bici B-001 en Z-03
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** se crean dos tareas RECOGER, una con vehiculoId P-001 y otra con vehiculoId B-001

### Requirement: CR2.W5 Idempotencia por vehículo
El proceso SHALL NOT crear una tarea `RECOGER` o `RECARGAR` si ya existe otra abierta (`PENDIENTE` o `ASIGNADA`) del mismo tipo para el mismo vehículo.

#### Scenario: CA7 No se duplica una RECOGER abierta del mismo vehículo
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y el patinete P-001 FUERA_DE_ESTACION en Z-01 con una tarea RECOGER PENDIENTE
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** sigue habiendo una sola tarea RECOGER para P-001

#### Scenario: CA8 No se duplica una RECARGAR abierta del mismo vehículo
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y P-018 con batería 19 % y una tarea RECARGAR ASIGNADA
- **WHEN** se ejecuta el proceso de rebalanceo
- **THEN** no se crea otra tarea RECARGAR para P-018
