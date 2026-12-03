VEREDICTO: APROBADO
Historia: US-9 · verificar: PASA · spec: 1ae54ea

## Hallazgos
Ninguno.

## Revisado
- Intención de la spec: el código cumple CA1–CA9 de `docs/historias/CR1.md` y CA10–CA14 del delta aprobado en la PR #64, no solo sus tests.
  - `validarDevolucionLibre` (`apps/api/src/domain/devolucion-libre.ts:33-46`) devuelve el primer error en este orden: `NO_ES_TITULAR`, `DEVOLUCION_LIBRE_NO_PERMITIDA`, zona inexistente, `ZONA_PROHIBIDA`, `DEVOLUCION_LIBRE_BLOQUEADA`.
  - Cuando la devolución es correcta, `devolverEnZona` (`apps/api/src/application/devolucion.ts:125-211`) hace todo en una transacción:
    - cierra el préstamo con `zona_destino_id`;
    - deja el vehículo `FUERA_DE_ESTACION` con `estacion_id = NULL` y `zona_id`;
    - rebaja la batería (E2 R11);
    - cobra con `cobrarPrestamo({ devolucionLibre: true })`. El recargo de 100 va aparte de la tarifa, así que ni el bono ni el tope lo tocan.
  - Un rechazo sale en la línea 157, antes de escribir nada.
  - La ruta exige estación o zona, nunca las dos ni ninguna, con el `refine` de `apps/api/src/http/devolucion.ts:12-14`.
  - Los tests comprueban valores concretos; no hay `toBeDefined` ni aserciones triviales.
  - El CA7 del delta (500 + 100 cobrados antes, se espera importe 100 y total 200) falla si se cuenta el recargo anterior o si se aplica el tope al recargo nuevo. El caso literal de la historia (tope alcanzado: 0 + 100) lo resuelve el mismo `cobrarPrestamo` (US-12 CA16).
  - Diferencia con el diseño: `design.md:9` dice que la zona inexistente se resuelve en `application` antes de llamar al dominio. El código la comprueba en el dominio, después de `DEVOLUCION_LIBRE_NO_PERMITIDA`. Así cumple el requisito de orden del delta (`specs/devolucion-libre/spec.md:80`) y CA4/CA13.
  - Los tests CA10–CA14 aparecen como huérfanos en el JSON porque no están en `fuenteCriterios`, pero sí en el delta aprobado (ADR-010). No es una puerta.
  - `docs/indice-reglas.md:29`, generado con `npm run indices`, atribuye E3 R4 a `devolucion-libre.test.ts`, que no prueba el recargo por exceso. Es un fallo del generador, no del código.
- Casos límite:
  - Con 3 devoluciones libres anteriores se rechaza (`>= MAX_DEVOLUCIONES_LIBRES`, línea 44); con 2 se acepta (CA8/CA9).
  - La ventana es `fin > now − 7 días`, medida en ms (líneas 49-52). Una de hace 8 días no cuenta (CA10). Que una de hace exactamente 7 días quede fuera es la pregunta abierta de `proposal.md:34`; no hay criterio que lo fije.
  - Las devoluciones en estación no cuentan, por el filtro `zona_destino_id IS NOT NULL` (`application/devolucion.ts:145`).
  - Los minutos se redondean hacia arriba y la batería baja ⌊min/3⌋ con mínimo 0, con las funciones de US-7.
  - Los importes van en céntimos enteros. El bono es el vigente al inicio del préstamo (E3 R2) y el tope usa el día de la devolución en Europe/Madrid (`pagadoEnDia` con `now`).
  - Un préstamo de más de 4 h devuelto en zona queda `excedido`, pero solo lleva el recargo de 100. El recargo por exceso de E3 R4 es de US-13, como dice la propuesta.
- Pureza de domain/: Grep de `Date.now`, `new Date()` sin argumentos, `Math.random`, `process.`, `fs.`, `fetch(`, `prepare(` y `infra/` en `apps/api/src/domain/`. Solo hay coincidencias en comentarios. Los `new Date(` con argumento de `bonos.ts:32`, `penalizacion.ts:22` y `reserva.ts:7` no son de US-9. `devolucionesLibresRecientes` recibe `now: Date`, como pide ADR-007.
- 409/422 y códigos:
  - El mapa de `apps/api/src/http/errores.ts:28-30` coincide con la tabla de ADR-004 (`docs/decisiones.md:79-81`) y con el delta: `DEVOLUCION_LIBRE_NO_PERMITIDA` 422, `ZONA_PROHIBIDA` 409, `DEVOLUCION_LIBRE_BLOQUEADA` 409. Siguen los precedentes de `TIPO_NO_APLICABLE` (422) y de `ESTACION_NO_OPERATIVA` y `LIMITE_INCIDENCIAS` (409).
  - `NO_ES_TITULAR` da 409. Una zona inexistente da 404 `NO_ENCONTRADO` y un cuerpo con estación y zona da 422 `PETICION_INVALIDA`, como fija ADR-009.
  - El cuerpo de error es `{ code, message }` (`enviarError`) y los `code` son los literales de CR1.
  - Como el resto de la tabla de ADR-004, los tres estados HTTP nuevos están pendientes de que un coach los confirme. Está documentado y no bloquea.
- ADR:
  - ADR-004 está ampliado con las tres filas, marcadas como pendientes, y coincide con el mapa de código.
  - ADR-007 se respeta y ADR-009 se aplica en 404/422.
  - ADR-005: esta revisión es independiente de la implementación.
  - Fuera del diff `1ae54ea..HEAD`: el test congelado desde la spec escribe los estados HTTP a mano (`apps/api/src/http/devolucion-libre.test.ts:13`) en lugar de leerlos del mapa, como pide `decisiones.md:57`. `ESTADO_HTTP` no se exporta y US-6, US-7 y US-14 siguen el mismo patrón.
- No verificable (si aplica): la confirmación del coach sobre el HTTP de los códigos de CR1, que está fuera del repositorio. Afecta por igual a toda la tabla de ADR-004.

> Nota de quien invoca: el `verificar` oficial da FALLA solo en `testsIntactos` porque cuenta `domain/cobro.test.ts` (US-12, rama de CR1), `http/bonos.test.ts` (US-14), `http/desbloqueo.test.ts` (US-6) y `http/devolucion.test.ts` (US-7), que llegan por merge (falso positivo hasta que se fusione la PR #102). El PASA de este informe es el de la versión corregida de #102; el JSON no se commitea.
