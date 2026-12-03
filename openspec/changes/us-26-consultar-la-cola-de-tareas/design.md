## Contexto

Lectura de la tabla `tarea` creada en US-23. Orden en SQL o en una función pura de dominio; sin reloj.

## Decisiones

- **`domain/tareas.ts`**: `ordenarCola(tareas)` ordena por rango de prioridad (`ALTA` 0, `MEDIA` 1, `BAJA` 2) y luego por `creadaEn` ascendente. Desempate final por `id` para que sea estable.
- **`http/tareas.ts`**: `GET /tareas` con `usuarioId` validado con zod; respuesta: array de `{ id, tipo, estacionId, vehiculoId, cantidad, prioridad, estado, asignadaA, creadaEn, hechaEn }`.
- Solo `PENDIENTE` y `ASIGNADA`.
