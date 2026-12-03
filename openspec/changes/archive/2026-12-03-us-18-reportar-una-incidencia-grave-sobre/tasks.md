## 1. Tests en rojo

- [x] 1.1 [US-18] Un test por criterio CA1–CA9 en `apps/api/src/http/incidencias-grave.test.ts`

## 2. Implementación

- [x] 2.1 [US-18] `domain/incidencias.ts`: `efectoGrave` (E4 R5)
- [x] 2.2 [US-18] `application/incidencias.ts`: aplicar el efecto y anular la reserva (`reserva.estado = 'ANULADA'`)
- [x] 2.3 [US-18] `application/devolucion.ts` (US-7): vehículo `AVERIADO` y viaje a 0 tras GRAVE del titular (E4 R7)
- [x] 2.4 [US-18] `application/devolucion.ts` (US-9): `devolverEnZona` deja el patinete `AVERIADO` en su zona con una GRAVE sin resolver y no cobra el viaje tras GRAVE del titular (E4 R5, R7; CA9)
