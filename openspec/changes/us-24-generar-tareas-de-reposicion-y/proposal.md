## Why

Historia **[US-24] Generar tareas de reposición y retirada** (issue #76, épica CR2): el OPERARIO recibe tareas `REPONER` y `RETIRAR` por urgencia para atender las estaciones vacías o llenas.

## What Changes

- El proceso de rebalanceo (`POST /api/rebalanceo`, US-23) crea `REPONER` si los reservables son menos del 25 % de la capacidad (CR2.W2) y `RETIRAR` si los docks libres son menos del 10 % (CR2.W3), con la comparación exacta y la `cantidad` indicada.
- Prioridad `ALTA` sin reservables (`REPONER`) o sin docks libres (`RETIRAR`); `MEDIA` en el resto (CR2.W6).
- Reglas cubiertas: CR2.W2, CR2.W3 y CR2.W6 (prioridad ALTA/MEDIA).

## Capabilities

### New Capabilities
- `tareas-reposicion-retirada`: reglas de creación de tareas REPONER y RETIRAR con cantidad y prioridad.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Horario, idempotencia y cancelación (US-23), RECOGER y RECARGAR (US-25), ordenación de la cola (US-26).

## Preguntas abiertas

- Depende de US-23 (endpoint, reloj inyectado `createApp({ db, ahora })` y tabla `tarea`); los tests asumen esa interfaz.
- «Reservables» se toma de E1 R3 y R6 (`DISPONIBLE` y, en patinetes, batería ≥ 20 %); «presentes» de E1 R2 (`DISPONIBLE`, `RESERVADO`, `AVERIADO`).
- ST-20 (CA9) no existe en la semilla: el test la crea.
