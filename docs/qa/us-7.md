VEREDICTO: RECHAZADO
Historia: US-7 · verificar: PASA · spec: c4d44ec

## Hallazgos
1. `apps/api/src/application/devolucion.ts:43` · sin CA (la spec deja este caso fuera en `openspec/changes/us-7-devolver-un-vehiculo/proposal.md:34` y `design.md:21`). Si el titular devuelve un préstamo ya `FINALIZADO`, la API responde 404 `NO_ENCONTRADO`, con el mensaje de `apps/api/src/http/devolucion.ts:20`. Pero el préstamo existe.
   - ADR-009 (`docs/decisiones.md:151`) reserva `NO_ENCONTRADO` para un «recurso que no existe».
   - Devolver un préstamo ya cerrado choca con el estado del recurso. Según ADR-004 eso es 409, como `TRANSICION_INVALIDA`.
   - La API se contradice con el mismo id: a u2 le responde 409 `NO_ES_TITULAR`, que da a entender que el préstamo existe, y a u1 le responde 404, que da a entender que no existe.
   - La decisión solo está en el comentario de las líneas 41–42. No figura en `docs/decisiones.md` ni en el change, que sigue diciendo «queda fuera hasta que una épica le dé código».

   **Esperado:** mantener la guarda. Sin ella, una segunda devolución volvería a cerrar el préstamo, recalcularía `fin` y `minutos`, y movería el vehículo aunque ya lo use otra persona. Antes de fusionar, registrar la decisión en un ADR nuevo, como exige ADR-009 (`docs/decisiones.md:154`) para los genéricos. Hay dos opciones:
   - Ampliar `NO_ENCONTRADO` a «no hay ningún préstamo en curso con ese id» y mantener el 404.
   - Fijar con el coach un código 409.

   Después, actualizar `design.md:21` y `proposal.md:34` del change con lo que se decida.

## Revisado
- **Intención de la spec:** el código cumple CA1–CA15, no solo sus tests. También cumple CA16–CA19, que están en la spec del change y no en `docs/historias/`; por eso el JSON los marca como huérfanos, y pasan.
  - R7 → R8 → R9 se comprueban en el orden de la tabla (`apps/api/src/domain/devolucion.ts:17-22`).
  - R10 se aplica en una transacción (`apps/api/src/application/devolucion.ts:67-77`): el préstamo pasa a `FINALIZADO` con `fin`, `estacion_destino_id`, `minutos` y `excedido`, y el vehículo queda `DISPONIBLE` en la estación con `zona_id = NULL`.
  - La respuesta 200 `{ prestamo: { id, estado, minutos, excedido, estacionDestinoId, inicio, fin } }` coincide con `design.md`.
  - Todos los rechazos salen antes de la transacción (`application/devolucion.ts:35, 40, 43, 58`), así que el préstamo y el vehículo no cambian.
  - Ningún test es trivial: comprueban el status, el `code` y las filas de la base. CA2, CA3 y CA5 no comprueban que el préstamo siga `EN_CURSO`, pero el código lo garantiza.
  - Decisión 4 (el cobro no se conecta): es correcta según `proposal.md:25`. Sin embargo, el change de US-12 deja esa integración a US-7 (`openspec/changes/us-12-cobrar-el-importe-al-devolver/design.md:17` y `:32`), así que ahora mismo no tiene dueño. La puerta humana debe asignarla; no es un fallo de este diff.
- **Casos límite:**
  - Minutos: ⌈ms / 60 000⌉ con `minutosFacturables` (`apps/api/src/domain/tarifas.ts:25-27`). 40:00 da 40 y 40:30 da 41.
  - `excedido` usa la duración real y un `>` estricto (`tarifas.ts:29-31`): 4 h justas dan `false`; 4 h 01 min dan `true`.
  - Batería: `max(0, batería − ⌊minutos / 3⌋)` con los minutos ya redondeados. Con 20 %: 2 min la dejan en 20, 3 min en 19 y 10 min en 17. Un patinete con 2 % queda en 0. Una bici sigue con `null`.
  - R9 usa `ocupados >= capacidad`: 12 de 12 da `ESTACION_LLENA`. Si la estación está inactiva y llena, R8 sale antes que R9.
  - No se comprueba el horario: a las 22:05 responde 200.
  - Docks ocupados: el SQL (`application/devolucion.ts:48`) cuenta todos los vehículos con ese `estacion_id`, sin filtrar por estado como hace E1 R2 (`apps/api/src/domain/estaciones.ts:31`). Hoy el resultado es el mismo, porque `EN_USO` siempre deja `estacion_id = NULL` (`apps/api/src/application/desbloqueo.ts:81`), y es lo que aprobó `design.md:13`. US-9 (`FUERA_DE_ESTACION`) tiene que mantener ese invariante o reutilizar `OCUPAN_DOCK`.
  - Decisión 3: `IdPrestamo` admite hasta 64 caracteres y cubre los UUID de US-6, que tienen 36. Un id con formato imposible responde 404, con el mismo criterio que US-6 y `/estaciones/:id`. Un `estacionId` mal formado responde 422 por la validación zod (ADR-004).
- **Pureza de domain/:** el Grep sobre `apps/api/src/domain/` no encuentra en `devolucion.ts` ningún `Date.now`, `new Date(`, `Math.random`, `process.`, `fs.`, `fetch(` ni acceso a la base. Solo importa `tarifas.js`, que también es puro. `cerrarPrestamo` recibe `now: Date`. Las lecturas y escrituras de la base están en `application/`.
- **409/422 y códigos:**
  - `NO_ES_TITULAR`, `ESTACION_NO_OPERATIVA` y `ESTACION_LLENA` responden 409, con los literales de E2 R7–R9 y del mapa `apps/api/src/http/errores.ts:16-18`.
  - `PETICION_INVALIDA` responde 422 y `NO_ENCONTRADO` responde 404 (ADR-009).
  - El cuerpo es siempre `{ code, message }`, a través de `enviarError`. `codigosDesconocidos` está vacío.
  - Decisión 2: el `refine` (`apps/api/src/http/devolucion.ts:12-14`) rechaza con 422 un cuerpo que trae a la vez `estacionId` y `zonaId`, o ninguna de las dos (CA19, y CR1 C2 dice «en lugar de»). Con solo `zonaId` responde 422 (`http/devolucion.ts:34-37`) antes de R7. Es un parche provisional que la spec deja a US-9 (`proposal.md:12, 25`), y US-9 tendrá que cambiarlo porque su CA5 exige `NO_ES_TITULAR` primero.
  - La excepción es el hallazgo 1.
- **ADR:**
  - ADR-007: se cumple. El reloj `ahora` se inyecta en `createApp` (`apps/api/src/app.ts:31`).
  - ADR-005: la spec la aprobó otra persona (PR #59), la implementación va en commits separados (5d4adbb, 2881c92, 5ef99f4) y esta revisión es independiente.
  - ADR-001 y ADR-002: no hay dependencias nuevas. `package.json` y el lock no cambian frente a `origin/main`.
  - ADR-004 y ADR-009: ver el hallazgo 1.
  - Los tests y el change no han cambiado desde `c4d44ec` (`git diff --stat` vacío). Todas las puertas del JSON están en `true` y `apps/api` pasa 100/100.
- **No verificable:** nada. La rama del hallazgo 1 y un cuerpo con solo `zonaId`, o con las dos claves, no tienen test; se comprobaron solo leyendo el código. No he vuelto a ejecutar los tests, como pide revisor.md.

## Decisión del equipo (03-dic)
Se mantiene la guarda y el 404. ADR-011 amplía `NO_ENCONTRADO` a «no hay préstamo en curso con ese id» y CA20 lo fija en la spec y en un test. US-7 vuelve a la puerta 2.
