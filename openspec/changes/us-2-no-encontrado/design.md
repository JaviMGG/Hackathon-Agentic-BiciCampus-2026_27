## Contexto

[US-2] (issue #10) ya está fusionada. `http/estaciones.ts` responde 404 con `{ message: 'Estación no encontrada' }` cuando `obtenerFicha` devuelve `null` (estación inexistente o inactiva, E1.R1). ADR-004 exige `{ code, message }` y ADR-009 asigna `NO_ENCONTRADO` al recurso inexistente.

## Decisiones

- **`http/estaciones.ts`**: el 404 de `GET /estaciones/:id` pasa a `{ code: 'NO_ENCONTRADO', message: 'Estación no encontrada' }`. No cambia el estado, ni domain ni application.
- No se distingue entre inexistente e inactiva: ambas son "no encontrada" para el USUARIO (E1.R1).

## Riesgos

- Ninguno relevante: los clientes que solo miran el estado 404 no se ven afectados.
