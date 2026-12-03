# panel-de-flota Specification

## Purpose

Permite al GESTOR ver en un panel la disponibilidad, los viajes, los ingresos, las incidencias abiertas, las estaciones más usadas y, desde CR2, la carga y eficacia del rebalanceo.

## Requirements

### Requirement: E4.Panel Acceso solo para el GESTOR
`GET /api/panel?usuarioId=…` SHALL responder 409 `ROL_NO_AUTORIZADO` a cualquier usuario que no sea GESTOR.

#### Scenario: CA1 Un USUARIO no puede ver el panel
- **GIVEN** el reloj en martes 1-dic-2026, 09:10
- **WHEN** u1 consulta GET /panel
- **THEN** responde 409 con { code: "ROL_NO_AUTORIZADO" }

### Requirement: E4.Panel KPI de flota
El panel SHALL calcular la disponibilidad (`DISPONIBLE` ÷ (vehículos − `AVERIADO`) × 100, un decimal), los viajes de hoy (préstamos con `inicio` en el día natural, Europe/Madrid), los ingresos de hoy (`importeCent + recargoCent` de los `FINALIZADO` con `fin` hoy, en céntimos), las incidencias abiertas (`ABIERTA` + `EN_REPARACION`, con desglose `GRAVE`/`LEVE`) y el top 3 de estaciones por salidas (`estacionOrigenId`) en los últimos 7 días.

#### Scenario: CA2 El panel con los datos semilla
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y los datos semilla (80 vehículos, B-060 AVERIADO, la incidencia GRAVE de B-060 ABIERTA)
- **WHEN** u5 consulta GET /panel
- **THEN** disponibilidad 100,0 % (79 de 79), 0 viajes hoy, 0 céntimos de ingresos (0,00 €), 1 incidencia abierta (1 GRAVE) y top 3 vacío

#### Scenario: CA3 Un viaje de hoy baja la disponibilidad y cuenta como viaje
- **GIVEN** el reloj en martes 1-dic-2026, 09:10, los datos semilla y un préstamo EN_CURSO de B-001 iniciado hoy a las 08:00 con B-001 EN_USO (preparado en el test)
- **WHEN** u5 consulta GET /panel
- **THEN** disponibilidad 98,7 % (78 de 79) y 1 viaje hoy

#### Scenario: CA4 Las incidencias abiertas cuentan ABIERTA y EN_REPARACION
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y la incidencia GRAVE de B-060 en EN_REPARACION (preparada en el test)
- **WHEN** u5 consulta GET /panel
- **THEN** el panel muestra 1 incidencia abierta (1 GRAVE)

#### Scenario: CA5 Los ingresos de hoy suman importe y recargo de los préstamos finalizados hoy
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y tres préstamos FINALIZADO (preparados en el test): uno con fin hoy, importeCent 150 y recargoCent 500; otro con fin hoy, importeCent 200 y recargoCent 0; y otro con fin ayer e importeCent 999
- **WHEN** u5 consulta GET /panel
- **THEN** los ingresos de hoy valen 850 céntimos (8,50 € en pantalla)

#### Scenario: CA6 El top 3 muestra como máximo las 3 estaciones con más salidas de los últimos 7 días
- **GIVEN** el reloj en martes 1-dic-2026, 09:10 y préstamos con inicio el 29-nov-2026 desde ST-01 (4), ST-02 (3), ST-03 (2) y ST-04 (1), y 5 préstamos con inicio el 20-nov-2026 desde ST-05 (preparados en el test)
- **WHEN** u5 consulta GET /panel
- **THEN** el top 3 es ST-01 (4 salidas), ST-02 (3) y ST-03 (2), y no incluye ST-04 ni ST-05

### Requirement: CR2.W11 KPI de tareas
El panel SHALL añadir «Tareas abiertas» (`PENDIENTE` + `ASIGNADA`) y «Tiempo medio de resolución» de las tareas `HECHA` en los últimos 7 días, en minutos (`hechaEn − creadaEn`, media redondeada hacia arriba).

#### Scenario: CA9 Tareas abiertas cuenta PENDIENTE y ASIGNADA
- **GIVEN** 2 tareas PENDIENTE, 1 ASIGNADA, 1 HECHA y 1 CANCELADA
- **WHEN** u5 consulta GET /panel
- **THEN** "Tareas abiertas" vale 3

#### Scenario: CA10 Tiempo medio de resolución en minutos de las HECHA de los últimos 7 días
- **GIVEN** el reloj en martes 1-dic-2026, 09:00 y dos tareas HECHA hace 2 días con 30 y 45 minutos entre creadaEn y hechaEn
- **WHEN** u5 consulta GET /panel
- **THEN** "Tiempo medio de resolución" vale 38 minutos (37,5 redondeado hacia arriba)

#### Scenario: CA11 Una tarea HECHA hace más de 7 días no cuenta
- **GIVEN** el reloj en martes 1-dic-2026, 09:00, una tarea HECHA el 23-nov-2026 de 100 minutos y otra HECHA hace 2 días de 30 minutos
- **WHEN** u5 consulta GET /panel
- **THEN** "Tiempo medio de resolución" vale 30 minutos
