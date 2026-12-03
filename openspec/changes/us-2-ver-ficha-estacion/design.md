## Contexto

Segunda historia de E1. Reutiliza `infra/db.ts` (esquema y semilla de US-1) y `domain/estaciones.ts`. Sin reloj. Capas http → application → domain → infra (ADR-007).

## Decisiones

- **`domain/estaciones.ts`**: se añade una función pura `fichaEstacion(estacion, vehiculos)` que reutiliza el cálculo de disponibilidad de US-1 y añade la lista de vehículos presentes ordenada por id, con `reservable` y `marca` (E1.R6, R7).
- **`application/estaciones.ts`**: `obtenerFicha(db, id)` devuelve la ficha o `null` si la estación no existe o está inactiva.
- **`http/estaciones.ts`**: `GET /estaciones/:id` → 200 con la ficha, 404 si `null`. El `:id` se valida con zod como cadena no vacía.
- **Respuesta**: `{ id, nombre, capacidad, bicisDisponibles, patinetesDisponibles, docksLibres, semaforo, vehiculos: [{ id, tipo, estado, bateria, reservable, marca }] }`. `marca` vale `"batería baja"` o `null`.
- **`reservable`**: `estado = DISPONIBLE` y, en patinetes, batería ≥ 20. (La regla completa de reserva es de E2; aquí solo se refleja E1.R6.)
- **Vehículos mostrados**: los presentes en la estación (DISPONIBLE, RESERVADO, AVERIADO), coherente con E1.R2.

## Riesgos

- El 404 no tiene código de error literal en la épica: se mantiene el cuerpo mínimo hasta que ADR-004 lo defina.
