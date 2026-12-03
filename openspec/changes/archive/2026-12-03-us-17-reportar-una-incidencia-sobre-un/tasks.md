## 1. Tests en rojo

- [x] 1.1 [US-17] Un test por criterio CA1–CA16 en `apps/api/src/http/incidencias-reportar.test.ts`

## 2. Implementación

- [x] 2.1 [US-17] `infra/db.ts`: tabla `incidencia`
- [x] 2.2 [US-17] `domain/incidencias.ts`: `validarReporte` y `gravedadDe` (R1–R4, R6)
- [x] 2.3 [US-17] `application/incidencias.ts` y `http/incidencias.ts`: `POST /api/vehiculos/:id/incidencias` con zod
