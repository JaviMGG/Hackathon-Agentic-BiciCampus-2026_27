## 1. Tests en rojo

- [ ] 1.1 [US-11] Un test por criterio CA1–CA10 en `apps/api/src/http/recoger.test.ts`

## 2. Implementación

- [ ] 2.1 [US-11] `infra/db.ts`: tabla `usuario` y `sembrarE2` con u1–u5 (si US-6 no está fusionada)
- [ ] 2.2 [US-11] `domain/recogida.ts`: `puedeRecoger` y `validarEstacionDestino` (E2 R8–R9, compartida con US-7)
- [ ] 2.3 [US-11] `application/recogida.ts`: caso de uso con transacción
- [ ] 2.4 [US-11] `http/recoger.ts` y registro en `createApp`: `POST /api/vehiculos/:id/recoger` con zod
