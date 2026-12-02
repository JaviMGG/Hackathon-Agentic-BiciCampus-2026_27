# Spec Delta

## Purpose

Permite al USUARIO abrir la ficha de una estación activa y ver qué vehículos hay, cuáles puede coger y cuántos docks quedan libres.

## ADDED Requirements

### Requirement: E1.R1 [US-2] Cuerpo NO_ENCONTRADO del 404 de la ficha (ADR-009)
[US-2] Cuando `GET /api/estaciones/:id` responde 404 porque la estación no existe o tiene `activa = false` (E1.R1), el sistema SHALL devolver el cuerpo `{ code: "NO_ENCONTRADO", message }`, conforme a ADR-004 y ADR-009.

#### Scenario: [US-2] CA6 Estación inexistente o inactiva responde 404 con code NO_ENCONTRADO
- **GIVEN** la semilla de E1 (ST-09 con activa = false; ST-99 no existe)
- **WHEN** un USUARIO consulta GET /estaciones/ST-99 y GET /estaciones/ST-09
- **THEN** ambas responden 404 con cuerpo `{ code: "NO_ENCONTRADO", message }`
