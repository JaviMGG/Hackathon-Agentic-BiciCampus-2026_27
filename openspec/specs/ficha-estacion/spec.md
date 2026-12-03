# ficha-estacion Specification

## Purpose

Permite al USUARIO abrir la ficha de una estación activa y ver qué vehículos hay, cuáles puede coger y cuántos docks quedan libres.

## Requirements

### Requirement: E1.R1 Una estación inactiva no tiene ficha
El sistema SHALL responder 404 a `GET /api/estaciones/:id` cuando la estación tenga `activa = false`.

#### Scenario: CA2 Una estación inactiva no tiene ficha
- **GIVEN** la semilla de E1 (ST-09 con activa = false)
- **WHEN** un USUARIO consulta GET /estaciones/ST-09
- **THEN** responde 404

### Requirement: E1.R2 E1.R3 Disponibilidad en la ficha
La ficha SHALL mostrar `docksLibres` (capacidad menos vehículos presentes: DISPONIBLE, RESERVADO y AVERIADO) y contar como disponibles solo los vehículos DISPONIBLE.

#### Scenario: CA1 Ficha de ST-08 con una bici averiada
- **GIVEN** la semilla de E1, donde B-060 está AVERIADO en ST-08 (capacidad 16, 7 vehículos presentes)
- **WHEN** un USUARIO consulta GET /estaciones/ST-08
- **THEN** la ficha muestra 4 bicisDisponibles, 2 patinetesDisponibles y 9 docksLibres

### Requirement: E1.R6 Batería baja
La ficha SHALL mostrar un patinete con batería inferior al 20 % con `reservable = false` y la marca "batería baja". Con batería del 20 % o más no lleva la marca.

#### Scenario: CA3 Patinete con batería baja en la ficha
- **GIVEN** la semilla de E1 (P-018 con batería 19 % en ST-07)
- **WHEN** un USUARIO consulta GET /estaciones/ST-07
- **THEN** la ficha muestra P-018 con reservable = false y la marca "batería baja"

#### Scenario: CA4 Patinete con batería 20 % en el límite no lleva la marca
- **GIVEN** la semilla de E1 (P-017 con batería 20 %)
- **WHEN** un USUARIO consulta la ficha de la estación de P-017
- **THEN** P-017 no lleva la marca "batería baja"

### Requirement: E1.R7 Vehículos ordenados por id
La ficha SHALL listar los vehículos ordenados por id.

#### Scenario: CA5 Vehículos de la ficha ordenados por id
- **GIVEN** la semilla de E1
- **WHEN** un USUARIO consulta GET /estaciones/ST-01
- **THEN** la ficha lista B-001 a B-010 y después P-001 a P-004

### Requirement: E1.R1 [US-2] Cuerpo NO_ENCONTRADO del 404 de la ficha (ADR-009)
[US-2] Cuando `GET /api/estaciones/:id` responde 404 porque la estación no existe o tiene `activa = false` (E1.R1), el sistema SHALL devolver el cuerpo `{ code: "NO_ENCONTRADO", message }`, conforme a ADR-004 y ADR-009.

#### Scenario: [US-2] CA6 Estación inexistente o inactiva responde 404 con code NO_ENCONTRADO
- **GIVEN** la semilla de E1 (ST-09 con activa = false; ST-99 no existe)
- **WHEN** un USUARIO consulta GET /estaciones/ST-99 y GET /estaciones/ST-09
- **THEN** ambas responden 404 con cuerpo `{ code: "NO_ENCONTRADO", message }`
