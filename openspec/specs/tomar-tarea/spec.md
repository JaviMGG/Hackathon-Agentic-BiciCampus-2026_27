# tomar-tarea Specification

## Purpose

Permite al OPERARIO tomar una tarea pendiente para responsabilizarse de ella, con un máximo de 3 tareas asignadas a la vez.

## Requirements

### Requirement: CR2.W7 Tomar una tarea
El OPERARIO SHALL poder tomar una tarea (`PENDIENTE` → `ASIGNADA`, `asignadaA` = su `usuarioId`) mediante `POST /api/tareas/:id/tomar`. Un usuario que no sea OPERARIO SHALL recibir 409 `ROL_NO_AUTORIZADO`; un OPERARIO con 3 tareas `ASIGNADA` SHALL recibir 409 `CUPO_OPERARIO`. Si fallan ambas, se devuelve `ROL_NO_AUTORIZADO`.

#### Scenario: CA1 u4 toma una tarea PENDIENTE
- **GIVEN** una tarea REPONER PENDIENTE de ST-07 y u4 sin tareas ASIGNADA
- **WHEN** u4 toma la tarea
- **THEN** la tarea pasa a ASIGNADA con asignadaA u4

#### Scenario: CA2 u4 con 2 tareas ASIGNADA puede tomar la tercera
- **GIVEN** u4 con 2 tareas ASIGNADA y una tarea PENDIENTE
- **WHEN** u4 toma la tarea
- **THEN** la tarea pasa a ASIGNADA y u4 tiene 3

#### Scenario: CA3 u4 con 3 tareas ASIGNADA no puede tomar una cuarta
- **GIVEN** u4 con 3 tareas ASIGNADA y una tarea PENDIENTE
- **WHEN** u4 toma la tarea
- **THEN** responde 409 con { code: "CUPO_OPERARIO" } y la tarea sigue PENDIENTE

#### Scenario: CA4 Un USUARIO no puede tomar tareas
- **GIVEN** una tarea REPONER PENDIENTE de ST-07
- **WHEN** u1 (rol USUARIO) toma la tarea
- **THEN** responde 409 con { code: "ROL_NO_AUTORIZADO" } y la tarea sigue PENDIENTE

#### Scenario: CA5 Si fallan rol y cupo, se devuelve la primera de la tabla
- **GIVEN** u1 (rol USUARIO) con 3 tareas ASIGNADA y una tarea PENDIENTE
- **WHEN** u1 toma la tarea
- **THEN** responde 409 con { code: "ROL_NO_AUTORIZADO" } y la tarea sigue PENDIENTE
