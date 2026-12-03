# completar-recogida-recarga Specification

## Purpose

Permite al OPERARIO completar tareas RECOGER (devolver el vehículo a una estación) y RECARGAR (batería al 100 %) para devolver vehículos a servicio.

## Requirements

### Requirement: CR2.W8 Completar RECOGER
Completar una tarea `RECOGER` ASIGNADA (`POST /api/tareas/:id/completar` con `{ usuarioId, estacionId }`) SHALL aplicar CR1 C7: el vehículo `FUERA_DE_ESTACION` pasa a `DISPONIBLE` en la estación indicada y la tarea a `HECHA`. Si la estación no tiene docks libres, SHALL responder 409 `ESTACION_LLENA` sin mover el vehículo.

#### Scenario: CA1 Completar RECOGER aplica CR1 C7
- **GIVEN** una tarea RECOGER ASIGNADA a u4 del patinete P-001 FUERA_DE_ESTACION en Z-01 y ST-02 con docks libres
- **WHEN** u4 completa la tarea con { estacionId: "ST-02" }
- **THEN** la tarea pasa a HECHA y P-001 queda DISPONIBLE en ST-02, sin zona

#### Scenario: CA2 Completar RECOGER en estación llena se rechaza
- **GIVEN** una tarea RECOGER ASIGNADA a u4 del patinete P-001 FUERA_DE_ESTACION en Z-01 y ST-07 con 12 vehículos de 12 de capacidad
- **WHEN** u4 completa la tarea con { estacionId: "ST-07" }
- **THEN** responde 409 con { code: "ESTACION_LLENA" }, la tarea sigue ASIGNADA y P-001 sigue FUERA_DE_ESTACION

### Requirement: CR2.W8 Completar RECARGAR
Completar una tarea `RECARGAR` ASIGNADA SHALL poner la batería del patinete al 100 % y la tarea en `HECHA`.

#### Scenario: CA3 Completar RECARGAR pone la batería al 100 %
- **GIVEN** una tarea RECARGAR ASIGNADA a u4 de P-018 DISPONIBLE en ST-07 con batería 19 %
- **WHEN** u4 completa la tarea con { } (sin más datos)
- **THEN** la tarea pasa a HECHA y P-018 tiene batería 100 %
