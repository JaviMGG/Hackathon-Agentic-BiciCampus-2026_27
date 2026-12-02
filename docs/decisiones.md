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

- **Estado:** Propuesta
- **Contexto:** el jurado y los tests comprueban los códigos de error, y las épicas los definen como contrato.
- **Decisión:**
  - Validación de entrada con zod en cada endpoint. Un fallo de validación devuelve 422.
  - `422` = petición inválida (validación o regla de negocio no cumplida); `409` = la petición choca con el estado actual del recurso. El cuerpo es `{ "code": "...", "message": "..." }`. Si fallan varias reglas, se devuelve la primera de la tabla de la épica.
  - Los `code` salen de las épicas. No se inventan.
  - Errores no previstos: 500 con `{ "code": "INTERNAL_ERROR", "message": "..." }` sin detalles internos al cliente. El detalle va al log del servidor.
- **Consecuencias:** todas las rutas usan el mismo formato, así que el frontend trata los errores de forma uniforme.
- **Límites:** nada de stack traces en la respuesta.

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
  - **Opus:** solo decisiones difíciles. Uso actual justificado:
    - **Agente `auditor-seguridad`** (una vez por épica, solo lectura + `npm audit`). Justificación: la seguridad es el criterio que más pesa en un producto que maneja pagos y desbloqueos de vehículos, y un fallo que se le escape no lo recupera ningún otro paso. Su consumo es acotado: una invocación por épica, sin escritura de código, así que el coste total es pequeño frente al presupuesto. Se mide con `node .claude/hooks/budget.js report`.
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

Índice de memoria: `.claude/memory/INDEX.md`. La numeración de la propuesta (reloj = ADR-002, 409/422 = ADR-003) no se usa aquí: en este documento la hora es ADR-007 y los errores son ADR-004.
