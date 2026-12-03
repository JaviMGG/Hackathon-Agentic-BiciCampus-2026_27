VEREDICTO: APROBADO
Historia: US-8 · verificar: PASA · spec: e97b2a8

## Hallazgos
Ninguno.

## Revisado
- Intención de la spec: el diff de producción de US-8 frente a `origin/main` son 4 ficheros: `domain/mantenimiento.ts`, `application/mantenimiento.ts`, `http/mantenimiento.ts` y `app.ts:4,30`. El resto de `e97b2a8..HEAD` llega de fusionar main (US-6, US-12, CR1), que ya tiene su propia revisión. Los criterios CA1–CA4 de `docs/historias/E2.md` y CA5–CA8 del change se cumplen en el código. CA5–CA8 aparecen como huérfanos en el JSON, pero están en `specs/mantenimiento-prestamos/spec.md` y pasan, igual que en US-6. `apps/api/src/application/mantenimiento.ts:16-43` lo hace todo en una sola transacción:
  - Las reservas `ACTIVA` que cumplen `reservaCaducada` (`domain/reserva.ts:11-13`, `now >= expiraEn`) pasan a `CADUCADA` y su vehículo a `DISPONIBLE` (líneas 20-28).
  - Los préstamos `EN_CURSO` con `excedido = 0` pasan a `excedido = 1` y su `estado` no cambia (líneas 31-40).
  - `http/mantenimiento.ts:10-12` responde 200 con `{ reservasCaducadas, prestamosExcedidos }`, y los contadores salen de `changes`.

  Decisiones del implementador:
  - Decisión 1: la idempotencia es correcta y CA8 la fija. Una precisión: el UPDATE de préstamo (línea 35) repite `excedido = 0`, pero no `estado = 'EN_CURSO'`. No tiene efecto porque la SELECT y el UPDATE van en la misma transacción síncrona de better-sqlite3.
  - Decisión 3: se reutilizan `reservaCaducada` y `esExcedido` (`domain/tarifas.ts:29-31`, `> 4 h` en ms) sin duplicar umbrales.

  Tests: comprueban status, estado del vehículo, estado de la reserva, la fila del préstamo con `toEqual` y el cuerpo exacto (CA7, CA8). Ninguna aserción es trivial. CA4 descarta `>=` en el exceso y CA5 descarta `>` en la caducidad.
- Casos límite:
  - Reserva: a las 09:19 no caduca (CA2), a las 09:20 justas sí (CA5) y a las 09:21 también (CA1). Coincide con `domain/reserva.ts` y con el R4 de US-6 (`expira_en > ?` en `application/desbloqueo.ts:56`): en su instante de expiración la reserva ya no bloquea al usuario y el mantenimiento la caduca. El caso de 09:20 queda resuelto como pregunta abierta en `proposal.md`.
  - Préstamo: con 4 h justas no se marca (CA4) y con 4 h 10 min sí (CA3). La duración va en milisegundos (ADR-007), así que con 4 h + 1 s ya está excedido, de acuerdo con «supera» en E2 R12.
  - Una reserva `CONSUMIDA` no se toca (CA6) y los préstamos `FINALIZADO` no se miran, como dice `proposal.md`.
  - Decisión 2: `liberar` (línea 22) solo cambia un vehículo que sigue `RESERVADO`, como pide el riesgo de `design.md`. Un vehículo `EN_USO` o `AVERIADO` no se pisa (CA6 lo comprueba para `EN_USO`).
  - Límite aceptado por el design: la condición no comprueba que el `RESERVADO` sea de esa misma reserva. Hoy no es alcanzable porque ningún código de producción crea reservas (US-4 está pendiente). Aviso para US-4 y E4: deben garantizar una sola reserva `ACTIVA` por vehículo.
  - `inicio IS NOT NULL` (línea 32) evita un `NaN` con la columna nullable. Una fecha corrupta da `NaN`, que no marca nada y no lanza excepción.
- Pureza de domain/: hice Grep de `Date.now`, `new Date(`, `Math.random`, `process.`, `fs.`, `fetch(` y `prepare(` en `apps/api/src/domain/`, sin contar los tests. No hay ningún hit en `mantenimiento.ts`. Los únicos `new Date(` llevan argumento y están en ficheros fuera de este diff (`bonos.ts:32`, `penalizacion.ts:22`, `reserva.ts:7`). `prestamoExcedido(inicio, now)` recibe la hora por parámetro y solo importa `./tarifas.js`. El acceso a base de datos está solo en `application/`.
- 409/422 y códigos: E2 R6 y R12 no definen código de error para el proceso de mantenimiento; `RESERVA_CADUCADA` es de US-5, al desbloquear. El endpoint no tiene cuerpo ni parámetros, así que no hay nada que validar con zod. Un JSON mal formado ya devuelve 422 `PETICION_INVALIDA` y un fallo imprevisto 500 `INTERNAL_ERROR`, los dos con `{ code, message }`, mediante el manejador global (`app.ts:41-52`). `codigosDesconocidos` está vacío.
- ADR:
  - ADR-007: la hora se inyecta. `ahora()` se llama una sola vez (`http/mantenimiento.ts:11`) y `now` baja a la capa de aplicación y al dominio. Es lo que pide `design.md` y el mismo patrón que US-6 (`http/desbloqueo.ts:38`). El reloj real por defecto solo está en la raíz de composición (`app.ts:30`).
  - ADR-008: es una historia técnica propia, con endpoint en vez de tarea y sin cron externo (E2 R12).
  - ADR-005: la spec la aprobó otra persona en la PR #60 (`139bb00`) y la implementación va en commits aparte (`ac7be65`, `2bdea56`, `dee8412`). `testsIntactosDesdeSpec.ok` es true y `git diff e97b2a8..HEAD -- apps/api/src/http/mantenimiento.test.ts` sale vacío.
  - ADR-004: sin contradicciones.
  - Decisión 4: no hay autenticación, conforme a E0 (`docs/epicas/E0.md:37`, «Autenticación real: fuera de alcance»). Cualquiera puede ejecutarlo, pero el proceso es idempotente y solo aplica a la hora del reloj lo que las reglas ya exigen.
  - JSON: todas las puertas son `true`. Vitest pasa `apps/api` 89/89 y `apps/web` 1/1, y `npm audit` no encuentra vulnerabilidades.
- No verificable: ninguno.
