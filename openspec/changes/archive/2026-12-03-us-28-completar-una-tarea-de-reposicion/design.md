## Contexto

Escritura sobre `tarea` y `vehiculo`. Regla pura con reloj inyectado (ADR-007); reutiliza la regla de estación llena de E2 R9.

## Decisiones

- **`domain/tareas.ts`**: `completarReposicion(tarea, origenODestino, vehiculos, ocupacionDestino, now)`. Orden de comprobación (W8): `VEHICULOS_INSUFICIENTES` (lista vacía), `VEHICULO_NO_DISPONIBLE` (no `DISPONIBLE` o no está en la estación de origen) y `ESTACION_LLENA` (`presentes + n > capacidad`).
- **Presentes** (E1 R2): `DISPONIBLE`, `RESERVADO` y `AVERIADO`.
- Se mueve `estacion_id` de los vehículos en una transacción junto con el estado de la tarea; no hay cambios parciales.
- **`http/tareas.ts`**: `POST /tareas/:id/completar`, cuerpo validado con zod; 422 para `VEHICULOS_INSUFICIENTES`, 409 para los demás.
