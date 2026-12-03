## 1. Tests en rojo

- [x] 1.1 [US-9] Un test por criterio CA1–CA14 en `apps/api/src/http/devolucion-libre.test.ts`

## 2. Implementación

- [x] 2.1 [US-9] `infra/db.ts`: columnas de cobro y `zona_destino_id` en `prestamo`, y tabla `bono` (si US-7, US-12 y US-14 no las traen)
- [x] 2.2 [US-9] `domain/devolucion-libre.ts`: `validarDevolucionLibre` y `devolucionesLibresRecientes` (CR1 C2, C3, C6)
- [x] 2.3 [US-9] `application/devolucion.ts`: rama de zona con cobro (`devolucionLibre: true`), batería y estado `FUERA_DE_ESTACION`
- [x] 2.4 [US-9] `http/devolucion.ts`: cuerpo con `estacionId` o `zonaId` y mapa de HTTP de los códigos nuevos
