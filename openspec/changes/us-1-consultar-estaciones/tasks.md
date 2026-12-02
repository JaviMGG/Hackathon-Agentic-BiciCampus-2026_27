## 1. Tests en rojo

- [ ] 1.1 [US-1] Un test por criterio CA1–CA9 en `apps/api/src/http/estaciones.test.ts`

## 2. Implementación

- [ ] 2.1 [US-1] `infra/db.ts`: esquema y semilla de E1 (más `Z-01`)
- [ ] 2.2 [US-1] `domain/estaciones.ts`: E1.R1–R4 y R7 como función pura
- [ ] 2.3 [US-1] `http/estaciones.ts` y `createApp({ db })`: `GET /api/estaciones`
- [ ] 2.4 [US-1] `infra/seed.ts` reutiliza `infra/db.ts`
