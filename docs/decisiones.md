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
  - **Opus:** solo decisiones difíciles. Ningún agente lo usa por ahora.
  - **Revisión y auditoría de solo lectura en Sonnet:** `revisor` (por historia) y `auditor-seguridad` (por épica). Ambos verifican contra listas cerradas (contratos, spec, ADR, zod, SQL preparado, secretos, `npm audit`) y no deciden arquitectura. El auditor estaba previsto en Opus; se cambió a Sonnet por coste y porque su trabajo es una comprobación sistemática. Riesgo asumido: un fallo sutil de lógica puede pasar desapercibido; se mitiga con la puerta humana (PUERTA 3) y `npm audit`. Se revisa si el informe de presupuesto (`node .claude/hooks/budget.js report`) o un hallazgo posterior lo pide. Justificación completa en `docs/sistema-agentes.md`.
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

Índice de memoria: `.claude/memory/INDEX.md`. La numeración de la propuesta (reloj = ADR-002, 409/422 = ADR-003) no se usa aquí: en este documento la hora es ADR-007 y los errores son ADR-004.
