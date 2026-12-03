## 1. Tests en rojo

- [ ] 1.1 [US-7] Un test por criterio CA1–CA20 en `apps/api/src/http/devolucion.test.ts`

## 2. Implementación

- [ ] 2.1 [US-7] `infra/db.ts`: tablas `usuario`, `prestamo`, `reserva` y `sembrarE2` (si US-6 no está fusionada)
- [ ] 2.2 [US-7] `domain/devolucion.ts`: `validarDevolucion`, `cerrarPrestamo`, `bateriaTrasDevolver` (E2 R7–R12)
- [ ] 2.3 [US-7] `application/devolucion.ts`: caso de uso con transacción
- [ ] 2.4 [US-7] `http/devolucion.ts` y registro en `createApp`: `POST /api/prestamos/:id/devolver` con zod
