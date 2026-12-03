## Why

Historia **[US-25] Generar tareas de recogida y recarga** (issue #77, épica CR2): el OPERARIO recupera los vehículos tirados fuera de estación y recarga los patinetes con poca batería.

## What Changes

- El proceso de rebalanceo (US-23) crea una tarea `RECOGER` por cada vehículo `FUERA_DE_ESTACION` (CR1) y una `RECARGAR` por cada patinete `DISPONIBLE` en estación con batería < 20 % (CR2.W4, E1 R6).
- Ambas con prioridad `BAJA` (CR2.W6) y sin duplicar una tarea abierta del mismo vehículo (CR2.W5).
- Reglas cubiertas: CR2.W4, CR2.W5 (por vehículo) y CR2.W6 (prioridad BAJA).

## Capabilities

### New Capabilities
- `tareas-recogida-recarga`: creación de tareas RECOGER y RECARGAR por vehículo.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Horario y cancelación (US-23), REPONER y RETIRAR (US-24), completar tareas (US-28, US-29), ordenación de la cola (US-26).

## Preguntas abiertas

- Depende de US-23 (endpoint `POST /api/rebalanceo`, reloj `createApp({ db, ahora })` y tabla `tarea`).
- Un vehículo `FUERA_DE_ESTACION` está en una zona, por eso `estacionId` es `null` (diccionario de CR2).
- Se aplica a bicis y patinetes `FUERA_DE_ESTACION` («cada vehículo», W4).
