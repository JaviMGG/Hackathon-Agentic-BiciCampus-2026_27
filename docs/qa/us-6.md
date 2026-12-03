VEREDICTO: APROBADO
Historia: US-6 · verificar: PASA · spec: c36dfcf

## Hallazgos
Ninguno.

## Revisado
- Intención de la spec: CA1–CA11 cumplidos en el código, no solo en su test. `apps/api/src/domain/desbloqueo.ts:51-58` aplica R1→R5 en el orden de la tabla de E2; `apps/api/src/application/desbloqueo.ts:76-82` crea el préstamo `EN_CURSO` con `estacion_origen_id` y pone el vehículo `EN_USO` con `estacion_id = NULL` en una transacción (coherente con E1 R2). Código `BC-XXXX` con `randomInt` en `application/`, con reintento ante el `UNIQUE`. R4 cuenta préstamo `EN_CURSO` o reserva `ACTIVA` no caducada (`expira_en > now`, coherente con E2 R6). Los tests comprueban status, `code`, estado del vehículo y fila del préstamo. CA12–CA15 son huérfanos en el JSON pero están en la spec del change y pasan.
- Casos límite: 07:00 aceptado (CA12) y 06:59 rechazado; 22:05 rechazado; cierre 22:00:00 inclusivo declarado en `proposal.md` (sin criterio que lo ejercite). Hora en `Europe/Madrid` vía `Intl`, sin depender de la zona del proceso. Batería 19 % rechazada, 20 % aceptada, bici con `null` no afectada; patinete con batería `null` cuenta como 0. Orden de reglas probado por CA10. R3 reutiliza `bloqueoActivo` con los `fin` de los préstamos `excedido = 1`.
- Pureza de `domain/`: sin `Date.now`, `new Date(`, `Math.random`, `process.`, `fs.`, `fetch(` ni acceso a BD en `desbloqueo.ts`, que recibe `now: Date`. Lecturas de BD y aleatoriedad en `application/`.
- 409/422 y códigos: `apps/api/src/http/errores.ts` coincide con ADR-004 y ADR-009. `FUERA_DE_SERVICIO` y `PETICION_INVALIDA` → 422, códigos de estado → 409, `NO_ENCONTRADO` → 404. Cuerpo siempre `{ code, message }` vía `enviarError`, sin números a mano en la ruta. `codigosDesconocidos` vacío en el JSON.
- ADR: sin contradicciones con ADR-004, ADR-005, ADR-007 ni ADR-009. Reloj `ahora` inyectable en `createApp` (ADR-007). Tablas `usuario`, `prestamo` y `reserva` según el diccionario de E2; columnas nulas de E3/CR1 y semilla u1–u5 valoradas como decisión de equipo, no hallazgo. El diff de producción no toca tests; `testsIntactosDesdeSpec` ok; puertas del JSON todas `true`.
- No verificable: nada.
