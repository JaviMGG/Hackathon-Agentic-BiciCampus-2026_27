## 1. Tests en rojo

- [ ] 1.1 [US-10] Un test por criterio CA1–CA9 en `apps/api/src/http/zonas.test.ts`

## 2. Implementación

- [ ] 2.1 [US-10] `infra/db.ts`: tabla `usuario` y `sembrarE2` con u1–u5 (si US-6 no está fusionada)
- [ ] 2.2 [US-10] `domain/zonas.ts`: `puedeCrearZona` y `siguienteIdZona`
- [ ] 2.3 [US-10] `application/zonas.ts`: alta y listado de zonas
- [ ] 2.4 [US-10] `http/zonas.ts` y registro en `createApp`: `POST` y `GET /api/zonas` con zod
