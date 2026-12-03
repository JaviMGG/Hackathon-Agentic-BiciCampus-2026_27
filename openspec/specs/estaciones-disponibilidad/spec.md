# estaciones-disponibilidad Specification

## Purpose

Permite al USUARIO consultar las estaciones activas del campus con las bicis, los patinetes y los docks libres, y un semáforo de ocupación.

## Requirements

### Requirement: E1.R1 Solo se listan las estaciones activas
El sistema SHALL listar únicamente las estaciones con `activa = true` en `GET /api/estaciones`. Los vehículos de una estación inactiva no se muestran.

#### Scenario: CA1 Solo se listan las estaciones activas
- **GIVEN** la semilla de E1 (8 estaciones activas y ST-09 inactiva)
- **WHEN** un USUARIO consulta GET /estaciones
- **THEN** la respuesta contiene 8 estaciones y ST-09 no aparece

### Requirement: E1.R2 Docks libres
El sistema SHALL calcular `docksLibres` como `capacidad` menos los vehículos presentes en la estación. Están presentes los vehículos `DISPONIBLE`, `RESERVADO` y `AVERIADO`; los `EN_USO` y los `FUERA_DE_ESTACION` (CR1.C4) no.

#### Scenario: CA2 ST-01 muestra su disponibilidad y semáforo
- **GIVEN** la semilla de E1
- **WHEN** un USUARIO consulta GET /estaciones
- **THEN** ST-01 (Ágora) tiene 10 bicisDisponibles, 4 patinetesDisponibles, 2 docksLibres y semáforo NORMAL

#### Scenario: CA3 Un vehículo AVERIADO ocupa dock
- **GIVEN** la semilla de E1, donde B-060 está AVERIADO en ST-08 (capacidad 16)
- **WHEN** un USUARIO consulta GET /estaciones
- **THEN** ST-08 tiene 9 docksLibres

#### Scenario: CA4 Un vehículo EN_USO no ocupa dock
- **GIVEN** la semilla de E1 y que P-004 pasa a EN_USO (preparado en el test)
- **WHEN** un USUARIO consulta GET /estaciones
- **THEN** ST-01 tiene 3 docksLibres

#### Scenario: CA9 Un patinete FUERA_DE_ESTACION no ocupa dock ni cuenta como disponible
- **GIVEN** la semilla de E1 y que P-017 pasa a FUERA_DE_ESTACION en Z-01
- **WHEN** un USUARIO consulta GET /estaciones
- **THEN** la estación de origen de P-017 tiene un dock libre más y un patinete disponible menos que en la semilla

### Requirement: E1.R3 Solo cuentan los vehículos DISPONIBLE
El sistema SHALL calcular `bicisDisponibles` y `patinetesDisponibles` contando solo vehículos en estado `DISPONIBLE`.

#### Scenario: CA5 Solo cuentan los vehículos DISPONIBLE
- **GIVEN** la semilla de E1, donde B-060 está AVERIADO en ST-08
- **WHEN** un USUARIO consulta GET /estaciones
- **THEN** ST-08 tiene 4 bicisDisponibles y 2 patinetesDisponibles

### Requirement: E1.R4 Semáforo de estación
El sistema SHALL devolver `semaforo` `VACIA` si no hay ningún vehículo `DISPONIBLE`, `LLENA` si `docksLibres = 0` y `NORMAL` en otro caso. Si se cumplen `VACIA` y `LLENA`, SHALL devolver `LLENA`.

#### Scenario: CA6 Semáforo VACIA sin vehículos DISPONIBLE
- **GIVEN** una estación activa con docks libres en la que todos sus vehículos están RESERVADO o AVERIADO (preparado en el test)
- **WHEN** un USUARIO consulta GET /estaciones
- **THEN** la estación tiene semáforo VACIA

#### Scenario: CA7 Si se cumplen VACIA y LLENA, gana LLENA
- **GIVEN** ST-07 (capacidad 12) con 12 vehículos presentes, todos RESERVADO o AVERIADO (preparado en el test)
- **WHEN** un USUARIO consulta GET /estaciones
- **THEN** ST-07 tiene docksLibres 0 y semáforo LLENA

### Requirement: E1.R7 Estaciones ordenadas por nombre
El sistema SHALL devolver las estaciones ordenadas por nombre.

#### Scenario: CA8 Estaciones ordenadas por nombre
- **GIVEN** la semilla de E1
- **WHEN** un USUARIO consulta GET /estaciones
- **THEN** la lista va ordenada por nombre: Acceso Camino de Vera, Ágora, Área Deportiva, Biblioteca General, CPI, ETSA, ETSID, ETSINF
