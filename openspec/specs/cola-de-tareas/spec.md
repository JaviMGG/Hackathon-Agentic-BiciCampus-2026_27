# cola-de-tareas Specification

## Purpose

Permite al OPERARIO ver la cola de tareas ordenada por prioridad y antigüedad para atender primero lo más urgente.

## Requirements

### Requirement: CR2.W6 Ordenación de la cola
La cola de tareas (`GET /api/tareas`) SHALL ordenarse por prioridad (`ALTA`, `MEDIA`, `BAJA`) y, a igual prioridad, por `creadaEn` ascendente (la más antigua primero).

#### Scenario: CA1 La cola se ordena por prioridad
- **GIVEN** tres tareas PENDIENTE: T-1 BAJA creada a las 07:00, T-2 MEDIA creada a las 08:00 y T-3 ALTA creada a las 09:00 (la más reciente)
- **WHEN** u4 consulta la cola de tareas
- **THEN** la cola devuelve T-3, T-2, T-1 (la prioridad manda sobre la antigüedad)

#### Scenario: CA2 A igual prioridad, la más antigua va primero
- **GIVEN** dos tareas MEDIA PENDIENTE: T-1 creada a las 08:00 y T-2 creada a las 07:00
- **WHEN** u4 consulta la cola de tareas
- **THEN** la cola devuelve T-2 antes que T-1
