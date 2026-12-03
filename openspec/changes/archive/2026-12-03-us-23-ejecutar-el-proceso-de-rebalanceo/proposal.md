## Why

Historia **[US-23] Ejecutar el proceso de rebalanceo** (issue #75, épica CR2): el OPERARIO necesita una cola de tareas fiable generada por un proceso con reloj inyectable, sin cron externo, que no duplique tareas ni deje obsoletas las PENDIENTE.

## What Changes

- Nuevo endpoint `POST /api/rebalanceo` que ejecuta el proceso con el reloj inyectado.
- Solo se ejecuta entre 07:00 y 22:00 (Europe/Madrid, ambos extremos incluidos) y solo evalúa estaciones activas (CR2.W1).
- Idempotencia: no se crea tarea si hay otra `PENDIENTE` o `ASIGNADA` del mismo tipo y estación o vehículo (CR2.W5).
- Las tareas `PENDIENTE` cuya condición ya no se cumple pasan a `CANCELADA`; las `ASIGNADA` no se tocan (CR2.W10).
- Nueva tabla `tarea` (diccionario de datos de CR2).
- Reglas cubiertas: CR2.W1, CR2.W5, CR2.W10.

## Capabilities

### New Capabilities
- `rebalanceo`: proceso que genera y cancela tareas del operario.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Cálculo de qué tareas se crean y con qué cantidad y prioridad (W2–W4, W6: US-24 y US-25), cola y toma de tareas (US-26, US-27), completar (US-28, US-29). Aquí solo se necesita la condición `REPONER` de W2 para ejercitar horario, idempotencia y cancelación.

## Preguntas abiertas

- La épica no define la respuesta fuera de horario: se devuelve 200 `{ ejecutado: false, creadas: 0, canceladas: 0 }`, sin código de error (W1 no lo asigna). Fijado en la spec delta y en los tests CA2 y CA4.
- La épica no dice cómo se inyecta el reloj en HTTP: `createApp({ db, ahora })` con `ahora: () => Date` (ADR-007).
- La épica no dice si fuera de horario también se cancelan tareas: no se hace nada (el proceso no se ejecuta).
