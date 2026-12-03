## Contexto

Tercera historia de E1; reutiliza esquema, semilla y `vehiculoFicha` (reservable y marca) de US-1 y US-2. Sin reloj. Capas http → application → domain → infra (ADR-007).

## Decisiones

- **`domain/vehiculos.ts`**: función pura `buscarVehiculos(vehiculos, estaciones, filtros)` con E1.R1, R5 y R7. Filtros opcionales combinados con Y; `bateriaMin` implica `tipo = PATINETE` y batería no nula. `soloDisponibles` equivale a `estado = DISPONIBLE`.
- **E1.R1**: se descartan los vehículos cuya `estacionId` pertenezca a una estación inactiva. Los `FUERA_DE_ESTACION` (sin estación, con zona) se muestran.
- **`application/vehiculos.ts`**: lee estaciones y vehículos y llama al dominio.
- **`http/vehiculos.ts`**: `GET /vehiculos` con la query validada con zod (`tipo`, `estacionId`, `soloDisponibles`, `bateriaMin` entero 0–100, `estado`); inválida → 422 `{ code: "PETICION_INVALIDA", message }` (ADR-009).
- **Respuesta**: array de `{ id, tipo, estado, estacionId, zonaId, bateria, reservable, marca }`, ordenado por id.

## Riesgos

- Parámetros inválidos sin código de error asignado (ver propuesta).
