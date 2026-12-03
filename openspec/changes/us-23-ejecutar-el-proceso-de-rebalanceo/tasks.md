## 1. Tests en rojo

- [ ] 1.1 [US-23] Un test por criterio CA1–CA12 en `apps/api/src/http/rebalanceo.test.ts`

## 2. Implementación

- [ ] 2.1 [US-23] `infra/db.ts`: tabla `tarea`
- [ ] 2.2 [US-23] `domain/rebalanceo.ts`: `planificarRebalanceo` (W1, W5, W10)
- [ ] 2.3 [US-23] `application/rebalanceo.ts` y `http/rebalanceo.ts`: `POST /api/rebalanceo`; `createApp` acepta `ahora`
