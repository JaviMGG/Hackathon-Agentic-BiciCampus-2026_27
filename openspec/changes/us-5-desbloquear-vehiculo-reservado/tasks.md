## 1. Tests en rojo

- [ ] 1.1 [US-5] Un test por criterio CA1–CA12 en `apps/api/src/http/desbloqueo-reserva.test.ts`

## 2. Implementación

- [ ] 2.1 [US-5] `infra/db.ts`: tablas `usuario`, `prestamo`, `reserva` y `sembrarE2` (si US-6 no está fusionada)
- [ ] 2.2 [US-5] `domain/desbloqueo.ts`: ampliar `validarDesbloqueo` con la reserva relevante y R6
- [ ] 2.3 [US-5] `application/desbloqueo.ts`: buscar la reserva relevante y consumirla al desbloquear
- [ ] 2.4 [US-5] `http/desbloqueo.ts`: sin cambios de contrato; cubrir los 409 nuevos
