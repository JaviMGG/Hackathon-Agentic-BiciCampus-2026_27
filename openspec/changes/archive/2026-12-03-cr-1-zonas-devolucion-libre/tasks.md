## 1. Tests en rojo

- [x] 1.1 [US-12] CA14–CA17 (recargo de devolución libre, CR1 C5) en `apps/api/src/domain/cobro.test.ts`
- [x] 1.2 [US-7] Precisar CA19 («ni estación ni zona») en su spec, su issue y el título de su test, en la rama de US-7

## 2. Implementación (tras `/spec US-12` y `/aprobar US-12`)

- [x] 2.1 [US-12] `cobrarPrestamo` en `domain/cobro.ts`: parámetro `devolucionLibre`, `recargoCent` 100 y `totalCent` con el recargo
