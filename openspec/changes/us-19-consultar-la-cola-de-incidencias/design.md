## Contexto

Lectura sobre la tabla `incidencia` de US-17. Capas http → application → domain → infra (ADR-007).

## Decisiones

- **`domain/incidencias.ts`**: `ordenarCola(incidencias)`: gravedad (`GRAVE` antes de `LEVE`), después `creadaEn` ascendente y, por último, `id`, para que el orden sea estable. Reutiliza el mismo módulo que US-17 y US-18.
- **`http/incidencias.ts`**: `GET /incidencias`, `usuarioId` y `estado` validados con zod; rol OPERARIO (u4 en la semilla), si no 409 `ROL_NO_AUTORIZADO`.
- **`sembrarE4(db)`** en `infra/db.ts`: inserta la incidencia semilla de FRENOS, ABIERTA, reportada por u2 el 29-nov-2026, sobre B-060.
