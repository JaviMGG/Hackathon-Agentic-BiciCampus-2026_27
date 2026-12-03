## 1. Tests en rojo

- [x] 1.1 [US-8] Un test por criterio CA1–CA8 en `apps/api/src/http/mantenimiento.test.ts`

## 2. Implementación

- [x] 2.1 [US-8] `infra/db.ts`: tablas `usuario`, `prestamo`, `reserva` y `sembrarE2` (si US-6 no está fusionada)
- [x] 2.2 [US-8] `domain/mantenimiento.ts`: `prestamoExcedido`; reutilizar `reservaCaducada`
- [x] 2.3 [US-8] `application/mantenimiento.ts`: caso de uso con transacción y contadores
- [x] 2.4 [US-8] `http/mantenimiento.ts` y registro en `createApp`: `POST /api/mantenimiento/ejecutar`
