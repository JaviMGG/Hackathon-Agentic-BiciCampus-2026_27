# Decisiones de arquitectura (ADR)

Registro de decisiones del proyecto. Cada entrada tiene contexto, decisión, consecuencias y límites. Cuando una decisión cambie, no la borres: añade una entrada nueva que la sustituya y marca la anterior como `Sustituida por ADR-XXX`.

Estados: **Aceptada** (vigente), **Propuesta** (pendiente de aprobación del equipo).

---

## ADR-001 · Stack fijado por el hackathon

- **Estado:** Aceptada
- **Contexto:** el jurado compara sistemas de agentes, no stacks. Hay que poder comparar equipos sobre la misma base.
- **Decisión:** Node.js 22 LTS, TypeScript estricto, Express 5 (puerto 3001, prefijo `/api`), SQLite con `better-sqlite3`, React + Vite (puerto 5173, proxy `/api`), Vitest (y Supertest en la API), npm workspaces.
- **Consecuencias:** cualquier cambio de stack necesita un ADR nuevo que lo justifique y que el equipo lo acepte.
- **Límites:** no sustituir piezas del stack por comodidad. Fuente: `.claude/hints/stack-y-estandares.md`.

---

## ADR-002 · Límites de dependencias

- **Estado:** Propuesta
- **Contexto:** cada dependencia añade superficie de ataque, tamaño y tiempo de instalación. Además, en un hackathon cada paquete nuevo es un riesgo de rotura de último minuto.
- **Decisión:**
  - Solo se añade una dependencia si no existe una alternativa razonable en el stack (ADR-001) y se anota aquí su motivo.
  - Dependencias de desarrollo: sin límite explícito, pero con justificación en el PR.
  - Dependencias de producción: lista cerrada. Actualmente `express`, `zod`, `better-sqlite3`, `react`, `react-dom`. Cualquier otra requiere ADR.
  - Nunca `npm install -g` ni paquetes sin revisar (`npm audit` sin vulnerabilidades altas).
- **Consecuencias:** `package.json` y `package-lock.json` cambian solo dentro de un PR revisado.
- **Límites:** el permiso de `settings.json` ya pide confirmación para `npm install <paquete>` de producción; este ADR lo complementa con el criterio, no lo sustituye.

---

## ADR-003 · Límites de presupuesto, iteraciones y tiempo

- **Estado:** Propuesta
- **Contexto:** cada miembro tiene ~50 $ de crédito de API, sin recargas. Un agente en bucle puede consumirlo en minutos.
- **Decisión:**
  - Presupuesto: `HACKATHON_BUDGET_USD` = 50 por persona. El hook de presupuesto (`.claude/hooks/budget.js`) avisa al 70 % y pide confirmación humana antes de lanzar subagentes al 90 %.
  - Iteraciones: máximo **2–3 vueltas de corrección** por tarea. Si no pasa, se escala a una puerta humana, no se reintenta sin límite.
  - Tiempo: cada historia tiene un tope de iteraciones (ver arriba) como sustituto del tiempo. No hay timeout configurado en los agentes; si se añade más adelante, va en un ADR nuevo.
  - Tests: ejecutar solo el fichero afectado (`npm run test -w <workspace> -- <fichero>`); la suite completa antes de abrir PR.
- **Consecuencias:** el coste por persona se registra con `node .claude/hooks/budget.js report` para `docs/evidencias/coste.md`.
- **Límites:** `.claude/hooks/**` y `settings.json` están protegidos. Un límite duro solo sería posible en `.claude/settings.local.json`, que es personal y no se commitea.

---

## ADR-004 · Gestión de errores de la API

- **Estado:** Propuesta (el HTTP de cada código está pendiente de confirmar con un coach)
- **Contexto:** el jurado y los tests comprueban los códigos de error, y las épicas los definen como contrato. Las épicas solo dicen "409 o 422" en general, sin asignar un estado a cada código. Varios códigos distintos comparten un mismo estado HTTP, así que lo que identifica el error es `code`, no el número.
- **Decisión:**
  - **El HTTP se asigna por código**, no por categoría. La tabla de abajo es la única fuente: cada código tiene un estado y un motivo.
  - El cuerpo es siempre `{ "code": "...", "message": "..." }`. Si fallan varias reglas, se devuelve la primera de la tabla de la épica.
  - Los `code` salen de las épicas. No se inventan ni se renombran.
  - Validación de entrada con zod en cada endpoint. Un fallo de validación devuelve 422.
  - Errores no previstos: 500 con `{ "code": "INTERNAL_ERROR", "message": "..." }` sin detalles internos al cliente. El detalle va al log del servidor.
  - Cambiar el estado de un código es una línea en esta tabla y en el mapa de código (`apps/api/src/http/`, cuando exista). Los tests leen el estado de ese mapa, no un número escrito a mano.
  - Los estados marcados como "pendiente" no son contrato hasta que un coach los confirme.

| Código | Épica | Motivo de la asignación | HTTP propuesto |
|---|---|---|---|
| `FUERA_DE_SERVICIO` | E2 R1 | Depende de la hora de la petición | 422 |
| `VEHICULO_NO_DISPONIBLE` | E2 R2 | Estado del vehículo | 409 |
| `USUARIO_BLOQUEADO` | E2 R3 | Estado del usuario | 409 |
| `PRESTAMO_ACTIVO` | E2 R4 | Estado del usuario | 409 |
| `BATERIA_INSUFICIENTE` | E2 R5 | Estado del vehículo | 409 |
| `RESERVA_CADUCADA` | E2 R6 | Estado de la reserva | 409 |
| `NO_ES_TITULAR` | E2 R7, E3 R8 | Permiso sobre el préstamo o la cuenta. Alternativa: 403 | 409 |
| `ESTACION_NO_OPERATIVA` | E2 R8 | Estado de la estación | 409 |
| `ESTACION_LLENA` | E2 R9 | Estado de la estación | 409 |
| `FECHA_NO_PERMITIDA` | E3 R6 | Fecha pasada: la petición es inválida en sí misma | 422 |
| `BONO_YA_ACTIVO` | E3 R7 | Choca con un bono vigente | 409 |
| `DESCRIPCION_INVALIDA` | E4 R1 | Petición mal formada | 422 |
| `TIPO_NO_APLICABLE` | E4 R2 | Petición inválida para ese vehículo | 422 |
| `INCIDENCIA_DUPLICADA` | E4 R3 | Choca con una incidencia abierta | 409 |
| `LIMITE_INCIDENCIAS` | E4 R4 | Límite diario alcanzado: estado del usuario | 409 |
| `TRANSICION_INVALIDA` | E4 R9 | Choca con el estado de la incidencia | 409 |
| `ROL_NO_AUTORIZADO` | E4 R8, panel | Permiso según rol. Alternativa: 403 | 409 |
| `DEVOLUCION_LIBRE_NO_PERMITIDA` | CR1 C2 | Petición inválida para ese vehículo (como `TIPO_NO_APLICABLE`). Propuesto en la spec de US-9, pendiente | 422 |
| `ZONA_PROHIBIDA` | CR1 C3 | Estado de la zona. Propuesto en la spec de US-9, pendiente | 409 |
| `DEVOLUCION_LIBRE_BLOQUEADA` | CR1 C6 | Límite de devoluciones libres: estado del usuario. Propuesto en la spec de US-9, pendiente | 409 |
| `CUPO_OPERARIO` | CR2 W7 | Cupo de tareas asignadas: estado del usuario (como `LIMITE_INCIDENCIAS`). Propuesto en la spec de US-27, pendiente | 409 |
| `VEHICULOS_INSUFICIENTES` | CR2 W8–W9 | Lista de vehículos vacía: la petición es inválida en sí misma. Propuesto en la spec de US-28, pendiente | 422 |

Fuera de la tabla, sin código de negocio: `404` para un recurso que no existe (p. ej. `GET /estaciones/ST-09`, E1) y `500 INTERNAL_ERROR`. Sus `code` genéricos (`NO_ENCONTRADO`, `PETICION_INVALIDA`) los fija ADR-009.

- **Consecuencias:** todas las rutas usan el mismo formato, así que el frontend trata los errores de forma uniforme. El frontend debe decidir según `code`, no según el estado HTTP, para que un cambio de estado no le rompa nada.
- **Límites:** nada de stack traces en la respuesta. Los estados "Alternativa" (403) están fuera de la convención 409/422 y necesitan la decisión del coach.
- **Excepción asumida: orden de E3 R8 en bonos** (auditoría de seguridad de E3, hallazgo 3, `docs/qa/seguridad-E3.md`). Al contratar un bono, la titularidad (R8, `NO_ES_TITULAR`) se comprueba después de R6 y R7 porque es el orden de la tabla de E3 y lo fija el test `[US-14] CA6` (`apps/api/src/http/bonos.test.ts`). No es la regla general «permisos antes que negocio»: aquí manda el orden de la épica.
  - **Riesgo asumido:** quien no es el titular recibe `BONO_YA_ACTIVO` o `NO_ES_TITULAR` según el titular tenga o no un bono en esas fechas, así que puede averiguar sus fechas de bono. No se crea nada.
  - **Por qué se acepta:** sin login (E0 deja fuera la autenticación) cualquiera puede declarar el `usuarioId` del titular y consultar su cuenta directamente, así que la excepción no revela nada que no se pueda conseguir ya. El servidor escucha en `127.0.0.1`.
  - **Cuándo se revisa:** si se añade autenticación real, R8 pasa a comprobarse antes que R6 y R7 con un CR sobre E3 y el test CA6 se actualiza en ese mismo change.

---

## ADR-005 · Gestión de errores de los agentes

- **Estado:** Propuesta
- **Contexto:** el sistema de agentes se evalúa por sus guardarraíles (criterio C). Un fallo silencioso o una auto-aprobación invalidan la trazabilidad.
- **Decisión:**
  - Si un paso falla, el agente reintenta como máximo 2–3 veces (ADR-003) y después para y avisa a una puerta humana con el error y lo que ha intentado.
  - Un agente nunca aprueba su propio trabajo: la validación la hace un revisor independiente.
  - Los errores y decisiones de cada fase se registran en `.claude/memory/` (o en el comentario de la PR) para poder trazarlos.
- **Consecuencias:** más pasos manuales, pero ningún fallo queda oculto.
- **Límites:** las puertas humanas son obligatorias en: aprobar historias, aprobar la spec y aceptar el veredicto de QA. Fuente: `.claude/hints/metodologia-sdd.md`.

---

## ADR-006 · Elección de modelo por tarea

- **Estado:** Propuesta
- **Contexto:** la rúbrica puntúa el uso adecuado del modelo (criterio E) y el presupuesto es limitado.
- **Decisión:**
  - **Haiku:** tareas mecánicas (clasificar, formatear, mover datos a issues, lint de specs).
  - **Sonnet (por defecto):** requisitos, specs, código y tests.
  - **Opus:** solo decisiones difíciles. Uso actual: agente `auditor-seguridad` (una vez por épica, solo lectura + `npm audit`), porque un fallo de seguridad que se le escape no lo recupera ningún otro paso. Se mide con `node .claude/hooks/budget.js report`.
  - **Revisión en Sonnet:** `revisor` (por historia), solo lectura, verifica contra listas concretas (contratos, spec, ADR, `docs/qa/us-n.json`). Sus decisiones pasan por la puerta humana (PUERTA 3).
  - Justificación completa en `docs/sistema-agentes.md`.
  - Se define el modelo en el frontmatter de cada agente (`model: haiku|sonnet|opus`).
- **Consecuencias:** cada agente declara su modelo; el coste por modelo se puede medir con el hook de presupuesto.
- **Límites:** Fable no está disponible en este evento. Fuente: `.claude/hints/modelos-y-presupuesto.md`.

---

## ADR-007 · Hora inyectable en el motor de reglas

- **Estado:** Propuesta
- **Contexto:** las reglas dependen de la hora (reservas de 10 min, excesos de 4 h, horario de 07:00 a 22:00, tope diario). Si una función llama a `Date.now()`, no se puede testear sin esperar. E0 exige un reloj simulable.
- **Decisión:**
  - Las funciones de `apps/api/src/domain/` reciben `now: Date` como parámetro. Ninguna lee el reloj.
  - Solo la capa de aplicación (`apps/api/src/application/`) obtiene la hora real y la pasa al dominio.
  - Zona horaria `Europe/Madrid` para días naturales y horarios; los cálculos de duración usan milisegundos.
  - Los tests fijan la hora (p. ej. martes 1-dic-2026 09:10) y comprueban el resultado al instante.
- **Consecuencias:** el dominio es puro y los tests son unitarios y rápidos. Cualquier regla nueva que necesite la hora debe recibirla por parámetro.
- **Límites:** nada de `Date.now()` ni `new Date()` sin argumentos dentro de `domain/`. Fuente: E0 (requisitos no funcionales) y E2 R1, R6, R12.

## ADR-008 · Granularidad de las historias de usuario

- **Estado:** Propuesta
- **Contexto:** hay que partir cada épica en historias sin que sean tan grandes que el contexto del agente se dispare ni tan pequeñas que el coste fijo (spec, revisión, PR) se multiplique. Una buena historia cumple INVEST: pequeña, independiente y probable.
- **Decisión:**
  - **Una historia por acción de usuario** (verbo + objeto): «Consultar estaciones», «Buscar vehículos», «Reservar vehículo», «Desbloquear vehículo», «Devolver vehículo»…
  - **No** se parte por endpoint (uno puede servir a varias acciones), ni por pantalla (una pantalla agrupa varias acciones), ni por regla.
  - **Cada regla `Rn` de la acción es criterio de aceptación** de esa historia. Si una regla aplica a varias acciones (E2 R1–R5 en reservar y desbloquear), aparece como criterio en cada historia afectada: cada acción tiene su endpoint y su test.
  - Un proceso sin acción de usuario (p. ej. mantenimiento de E2 R6/R12) es una historia técnica propia.
  - Todas las reglas y todos los ejemplos de la épica deben quedar cubiertos por algún criterio (se comprueba en la tabla de cobertura del borrador).
  - Tamaño objetivo **S o M**. Si sale L, se parte por variante de la acción (p. ej. desbloquear con reserva y sin ella), nunca por regla.
  - Ids `US-n` globales y estables entre épicas. Cabecera de cada historia: `## [US-n] Título`.
- **Consecuencias:** la skill `gherkin` y el agente `analista` aplican esta regla; `scripts/publicar.js` separa las historias por esa cabecera.
- **Límites:** un cambio de requisitos modifica historias existentes (mismo `US-n`) o añade nuevas; no renumera.

---

## ADR-009 · Códigos de error genéricos (petición inválida y no encontrado)

- **Estado:** Aceptada
- **Contexto:** ADR-004 exige siempre `{ code, message }` y que los `code` salgan de las épicas. Pero ninguna épica define un código para una petición mal formada (falla la validación de zod) ni para un recurso que no existe. El revisor rechazó US-3 por un 422 sin `code` (`docs/qa/us-3.md`), y US-2 ya devuelve un 404 sin `code`. Sin una decisión común, cada historia de E2–E4 tendría el mismo problema.
- **Decisión:**
  - Petición mal formada (validación de entrada) → **422** `{ "code": "PETICION_INVALIDA", "message": "..." }`.
  - Recurso que no existe → **404** `{ "code": "NO_ENCONTRADO", "message": "..." }`.
  - Son los únicos códigos que no salen de una épica. Los códigos de negocio siguen siendo los de la tabla de ADR-004: si una épica define un código para el caso, manda el de la épica (p. ej. `DESCRIPCION_INVALIDA` en E4 R1).
- **Consecuencias:** US-3 vuelve a la puerta 2 con un test que fija `PETICION_INVALIDA`. US-2 se corrige con un change de OpenSpec propio (`us-2-no-encontrado`), no parcheando el código. La skill `reglas-dominio` los incluye para que `/implementar` los use desde la primera vuelta.
- **Límites:** no se crean más códigos genéricos sin un ADR nuevo.

---

## ADR-010 · Se elimina la puerta 1 (aprobar historias)

- **Estado:** Aceptada
- **Contexto:** en la revisión con stakeholders del 02-dic (18:45) nos dijeron que aprobar las historias antes de publicarlas es innecesario si se refinan dentro de la spec con un bucle. En la práctica, la puerta 1 era el principal atasco: E3, E4 y CR2 esperaban a que una persona cambiara una línea, mientras las puertas 2 y 3 ya revisan lo importante.
- **Decisión:**
  - El agente `analista` genera las historias y `scripts/publicar.mjs` las publica directamente, sin exigir `ESTADO: APROBADO`.
  - La skill `/spec` refina los criterios del issue frente a la épica (y al CR que la modifique) antes de escribir la spec: como máximo 2 vueltas; si sigue sin estar claro, para y avisa.
  - En la **puerta 2** la persona revisa la spec **y** los criterios refinados. La **puerta 3** (fusionar el PR) no cambia.
- **Consecuencias:** quedan 2 puertas humanas; ningún agente se aprueba a sí mismo (ADR-005). Se mantienen los nombres "puerta 2" y "puerta 3" para no romper el historial de `estado.md` ni de los commits.
- **Límites:** la puerta 2 la aprueba una persona distinta de quien lanzó el ciclo.

---

## ADR-011 · `NO_ENCONTRADO` también cubre «no hay préstamo en curso con ese id»

- **Estado:** Aceptada (decisión del equipo tras la revisión de US-7, 03-dic; la valida la puerta 2 de la PR #59)
- **Contexto:** E2 no define qué pasa al devolver un préstamo ya `FINALIZADO`. ADR-009 reserva `NO_ENCONTRADO` para «recurso que no existe» y no permite más códigos genéricos sin un ADR nuevo. El revisor rechazó US-7 (`docs/qa/us-7.md`) porque el titular recibía 404 por un préstamo que sí existe, y eso no lo cubría ningún ADR. La guarda no se puede quitar: sin ella, una segunda devolución recalcularía `fin` y `minutos` y movería un vehículo que quizá ya usa otra persona.
- **Decisión:**
  - Para devolver, el recurso es **el préstamo en curso**. Si el préstamo no existe, o si su titular lo devuelve cuando ya no está `EN_CURSO` → **404** `{ "code": "NO_ENCONTRADO", "message": "..." }`, sin cambiar el préstamo ni el vehículo.
  - A otro usuario se le sigue respondiendo E2 R7 (`NO_ES_TITULAR`), que es la primera regla de la tabla.
  - No es un código nuevo: amplía el alcance de `NO_ENCONTRADO` de ADR-009.
- **Consecuencias:** US-7 CA20 lo fija con un test. US-9 (devolución en zona libre) comparte la guarda.
- **Límites:** solo cubre acciones sobre un préstamo en curso (devolver). Cualquier otro caso de «recurso en un estado que no permite la acción» sigue necesitando un código de épica o un ADR nuevo.

---

## ADR-012 · La reserva anulada por una incidencia GRAVE queda `ANULADA`

- **Estado:** Propuesta en la spec de US-18 (CA2 y su test), aprobada en la puerta 2 de la PR #96; la confirma la puerta 3.
- **Contexto:** E4 R5 dice que, si el vehículo estaba `RESERVADO`, una incidencia `GRAVE` anula la reserva. El enum de reserva de E2 solo tiene `ACTIVA`, `CONSUMIDA` y `CADUCADA`, y ninguno describe una reserva cancelada por avería: `CADUCADA` es «pasaron 10 minutos» (E2 R6) y haría que US-5 respondiera `RESERVA_CADUCADA` al titular. El revisor de US-18 pidió dejarlo registrado (`docs/qa/us-18.md`).
- **Decisión:**
  - La reserva pasa a `ANULADA` en la misma transacción que deja el vehículo `AVERIADO` (US-18).
  - `reserva.estado` no tiene `CHECK` en el esquema: admite los tres valores de E2 y `ANULADA`.
  - Una reserva `ANULADA` no cuenta para nada: no ocupa al usuario (E2 R4), no la caduca el mantenimiento (US-8, solo mira `ACTIVA`) y no es la reserva propia de US-5, así que desbloquear ese vehículo sigue las reglas de US-6 (`VEHICULO_NO_DISPONIBLE` mientras esté `AVERIADO`).
- **Consecuencias:** no hay código de error nuevo. Si el equipo prefiere otro nombre, se cambia con un CR sobre el diccionario de E2.
- **Límites:** solo para la anulación de E4 R5. Cualquier otro estado de reserva necesita CR o un ADR nuevo.

---

## ADR-013 · La spec se archiva en la rama de la historia, entre el revisor y la puerta 3

- **Estado:** Aceptada (03-dic; la valida la puerta 3 de su PR)
- **Contexto:** el flujo no tenía paso de archivo. Con 31 historias y changes ya fusionados en `main`, `openspec/specs/` (la fuente de verdad según `CLAUDE.md`) estaba vacío, todos los changes seguían abiertos con sus tareas a `0/N` y la columna Spec de `docs/indice-reglas.md` salía «—» en las 39 reglas.
- **Decisión:**
  - Tras el veredicto APROBADO del revisor y antes de la PUERTA 3, en la rama de la historia: `openspec archive us-n-<slug> -y`, `npm run indices` y commit `archivar([US-n])` (`/ciclo`, sección 3b; paso 8 de `docs/sistema-agentes.md`).
  - No antes: el revisor lee el change en `openspec/changes/`. No después: `main` nunca tiene código fusionado sin su spec consolidada.
  - Un change de CR se archiva en la rama de la última historia que reabre. Si dos changes tocan la misma capacidad, se archiva primero el que la crea.
  - `openspec/specs/` nunca se edita a mano.
- **Consecuencias:** una PR por historia lleva código y spec juntos. Un rechazo del revisor no obliga a deshacer nada. Los 31 changes anteriores se archivaron en bloque al introducir este ADR (`us-12` antes que `cr-1`; `us-2-ver-ficha-estacion` antes que `us-2-no-encontrado`).
- **Límites:** solo cambia cuándo se archiva; no cambia las puertas 2 y 3 ni quién las supera.

---

## ADR-014 · Horizonte máximo de 60 días para contratar un bono

- **Estado:** Propuesta (decisión del equipo tras la auditoría de seguridad de E3, hallazgo 1, `docs/qa/seguridad-E3.md`); la valida la puerta 2 de la PR de `fix-auditorias`.
- **Contexto:** E3 R6 solo prohíbe que `desde` sea anterior a hoy. Sin límite superior, un `desde` como `9999-12-31` pasaba la validación y `hasta = desde + 29 días` caía en el año 10000, que `toISOString()` escribe con formato ampliado (`+010000-01-29`). Esa cadena rompe la comparación de días como texto en `bonoVigente` y en el solapamiento.
- **Decisión:**
  - `desde` debe estar entre hoy y, **como máximo, 60 días después de hoy**, contando el día natural en `Europe/Madrid` (`HORIZONTE_BONO_DIAS` en `apps/api/src/domain/bonos.ts`).
  - Si se pasa, se responde `FECHA_NO_PERMITIDA` (422), el mismo código de E3 R6: es la misma regla («fecha de inicio no permitida»), no un código nuevo.
  - La comprobación está en el dominio (`contratarBono`), con el reloj inyectado (ADR-007).
- **Consecuencias:** ningún test existente contrata más allá de 60 días (el más lejano es +43), así que no hizo falta subir el límite. Tests: `apps/api/src/domain/bonos-horizonte.test.ts` (+60 se acepta, +61 y `9999-12-31` no) y `apps/api/src/http/bonos-cuenta-validacion.test.ts`.
- **Límites:** el valor de 60 días es del equipo, no de la épica. Si negocio pide otro horizonte, se cambia la constante y este ADR, o se hace un CR sobre E3.

---

## ADR-015 · La cola de tareas solo la consulta el OPERARIO

- **Estado:** Propuesta (decisión del equipo tras la auditoría de seguridad de E4, hallazgo 1, `docs/qa/seguridad-E4.md`); la valida la puerta 2 de la PR de `fix-auditorias`.
- **Contexto:** CR2 no define quién puede consultar la cola de tareas ni con qué error (nota final de `docs/historias/CR2.md`). La primera versión de US-26 comprobaba usuario y rol, pero el revisor la rechazó porque CR2 no lo pedía y en la 2.ª vuelta se quitó la guarda (`docs/qa/us-26.md`). La auditoría de E4 señaló el efecto: con cualquier `usuarioId` bien formado, aunque no exista, cualquiera obtenía la cola completa, con estaciones, vehículos y los ids de los operarios (`asignadaA`). Es lo contrario de lo que se hace en la cola de incidencias (E4 R8). Tras la auditoría, el equipo decide volver a ponerla.
- **Decisión:** en `GET /api/tareas?usuarioId=…`:
  - `usuarioId` mal formado o de un usuario que no existe → **422** `PETICION_INVALIDA` (ADR-009).
  - Usuario cuyo rol no es `OPERARIO` → **409** `ROL_NO_AUTORIZADO`, igual que E4 R8. El código ya existe (E4 R8, CR2 W7).
  - El rol se decide en el dominio (`puedeVerColaTareas` en `apps/api/src/domain/tareas.ts`).
- **Consecuencias:** ningún test existente de US-26 llama con un usuario que no sea `OPERARIO` (todos usan `u4`), así que se implementan el 422 y el 409 sin tocar ningún test. La web ya llama con el operario (`VistaOperario`). Tests: `apps/api/src/http/tareas-seguridad.test.ts`.
- **Límites:** solo para la cola de tareas. Sin login (E0) el rol se basa en el `usuarioId` que declara el cliente, como en el resto de la API.

---

## ADR-016 · `/rebalanceo` y `/mantenimiento/ejecutar` son procesos del sistema sin control de rol

- **Estado:** Propuesta (decisión del equipo tras la auditoría de seguridad de E4, hallazgos 2 y 3, `docs/qa/seguridad-E4.md`); la valida la puerta 2 de la PR de `fix-auditorias`.
- **Contexto:** `POST /api/rebalanceo` (CR2 W1) y `POST /api/mantenimiento/ejecutar` (E2 R6 y R12) no piden ninguna identificación: cualquier cliente que llegue a la API puede lanzarlos. La auditoría propone exigir un `usuarioId` con rol o documentar la decisión.
- **Decisión:**
  - Son **procesos del sistema**, no acciones de un usuario: no tienen cuerpo ni control de rol. No hay cambios de código.
  - La web los llama sin cuerpo; exigir un `usuarioId` obligaría a cambiar el contrato y la web sin ganar seguridad real, porque sin login el `usuarioId` lo declara el propio cliente.
- **Riesgo asumido:** cualquiera que alcance la API puede crear o cancelar tareas `PENDIENTE` y caducar reservas o marcar préstamos excedidos sin esperar a la ejecución programada. Se acepta porque:
  - los dos procesos son idempotentes y solo aplican las reglas con el reloj del servidor (inyectado, ADR-007): el cliente no controla la hora ni los datos;
  - el servidor escucha en `127.0.0.1` (`apps/api/src/server.ts`);
  - E0 deja fuera la autenticación.
- **Límites:** si el servidor se expone fuera de `127.0.0.1` o se añade autenticación, estos endpoints pasan a exigir un rol (o se sacan de la API pública) con un ADR nuevo.

---

Índice de memoria: `.claude/memory/INDEX.md`. La numeración de la propuesta (reloj = ADR-002, 409/422 = ADR-003) no se usa aquí: en este documento la hora es ADR-007 y los errores son ADR-004.
