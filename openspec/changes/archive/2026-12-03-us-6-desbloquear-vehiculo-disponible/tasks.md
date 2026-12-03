## 1. Tests en rojo

- [x] 1.1 [US-6] Un test por criterio CA1–CA15 en `apps/api/src/http/desbloqueo.test.ts`

## 2. Implementación

- [x] 2.1 [US-6] `infra/db.ts`: tablas `usuario`, `prestamo`, `reserva` y `sembrarE2`
- [x] 2.2 [US-6] `domain/desbloqueo.ts`: `validarDesbloqueo` (E2 R1–R5, con `bloqueoActivo` para R3)
- [x] 2.3 [US-6] `application/desbloqueo.ts`: caso de uso con transacción y código `BC-XXXX`
- [x] 2.4 [US-6] `http/desbloqueo.ts` y registro en `createApp` con `ahora` inyectable; `POST /api/vehiculos/:id/desbloquear` con zod
