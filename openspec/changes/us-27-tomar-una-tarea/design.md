## Contexto

Escritura sobre la tabla `tarea` de US-23. Regla pura sin reloj.

## Decisiones

- **`domain/tareas.ts`**: `tomarTarea(tarea, usuario, asignadasActuales)` devuelve la tarea `ASIGNADA` o un error. Orden de comprobación: rol (`ROL_NO_AUTORIZADO`) y después cupo (`CUPO_OPERARIO`, con `asignadasActuales >= 3`).
- **`http/tareas.ts`**: `POST /tareas/:id/tomar`, cuerpo `{ usuarioId }` validado con zod; error `{ code, message }` con 409.
- El cupo cuenta las tareas `ASIGNADA` con `asignadaA` igual al usuario.
