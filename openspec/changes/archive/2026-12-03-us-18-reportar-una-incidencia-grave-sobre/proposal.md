## Why

Historia **[US-18] Reportar una incidencia grave sobre un vehículo reservado o en uso** (issue #67, épica E4): el USUARIO avisa de una avería grave aunque el vehículo esté reservado o en uso, y no paga un viaje con frenos o neumáticos fallando.

## What Changes

- El alta de incidencias de US-17 (`POST /api/vehiculos/:id/incidencias`) aplica el efecto de la gravedad `GRAVE`: vehículo `AVERIADO` (E4 R5), reserva `ANULADA` si estaba `RESERVADO`, y préstamo `EN_CURSO` intacto si estaba `EN_USO`.
- Al devolver (US-7), un vehículo con GRAVE queda `AVERIADO` y, si el titular la reportó con el préstamo en curso, `importeCent` 0 y sin recargo (E4 R7).
- Un `AVERIADO` no se reserva (US-4) ni se desbloquea (US-6): 409 `VEHICULO_NO_DISPONIBLE` (E2 R2).
- Reglas cubiertas: E4 R5 y R7.

## Capabilities

### New Capabilities
- `incidencia-grave`: efecto de una incidencia GRAVE sobre el vehículo, la reserva y el cobro.

### Modified Capabilities
(ninguna: no existen aún specs archivadas de reserva, desbloqueo ni devolución)

## Fuera de alcance

Validaciones del reporte (US-17), cola y ciclo de vida de las incidencias (US-19 a US-21), cálculo de tarifas (US-12).

## Preguntas abiertas

- La reserva «anulada» se modela con `reserva.estado = 'ANULADA'` (US-5 define `ACTIVA` y `CADUCADA`); hay que añadir el valor al esquema.
- La marca «el titular reportó una GRAVE durante el préstamo» se deduce de la incidencia (mismo usuario y vehículo, creada tras el `inicio` del préstamo); no se añade columna.
- Los criterios CA4 a CA6 usan un viaje de 62 min para que la tarifa normal (150 céntimos) se distinga de 0.
- Dependencias: US-4 (reservar), US-6 (desbloquear), US-7 (devolver), US-12 (importe) y US-17 (tabla `incidencia`); `sembrarE2` y `createApp({ db, ahora })` de US-6.
