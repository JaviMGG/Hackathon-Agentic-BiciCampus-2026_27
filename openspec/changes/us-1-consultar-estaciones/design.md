## Contexto

Primera historia con persistencia: no hay esquema ni semilla. Capas http → application → domain → infra (ADR-007: sin reloj aquí, esta consulta no depende de la hora).

## Decisiones

- **`domain/estaciones.ts`**: función pura que, dadas estaciones y vehículos, devuelve la lista con `bicisDisponibles`, `patinetesDisponibles`, `docksLibres` y `semaforo` ordenada por nombre. Aquí viven E1.R1–R4 y R7.
- **`infra/db.ts`**: `abrirBaseDeDatos(ruta = ':memory:')` y `sembrarE1(db)`. `infra/seed.ts` (script `npm run seed`) los usa sobre `apps/api/data/bicicampus.db`. Los tests usan memoria, nunca el fichero.
- **`createApp({ db })`**: la base se inyecta para poder testear con Supertest sin puertos ni disco. `GET /api/estaciones` en `http/estaciones.ts`.
- **Esquema mínimo** (los tests lo usan para preparar casos): `estacion(id, nombre, capacidad, activa)` y `vehiculo(id, tipo, estacion_id, zona_id, estado, bateria)`. `estado` admite `DISPONIBLE`, `RESERVADO`, `EN_USO`, `AVERIADO` y `FUERA_DE_ESTACION`. `zona(id, nombre, tipo)` con `Z-01` sembrada para CR1.C4.
- Respuesta: `[{ id, nombre, bicisDisponibles, patinetesDisponibles, docksLibres, semaforo }]`. Sin errores de negocio en esta historia.

## Riesgos

- CA9 depende de la zona `Z-01` (CR1.C1), que formalmente crea US-10: se siembra como dato, sin endpoints.
