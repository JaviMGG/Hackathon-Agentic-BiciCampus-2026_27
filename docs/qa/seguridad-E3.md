VEREDICTO: APROBADO
Épica: E3 · npm audit: 0 vulnerabilidades (crítica 0 · alta 0 · moderada 0 · baja 0 · info 0; 76 dependencias de producción, 202 de desarrollo, 94 opcionales)

## Hallazgos
1. [medio] `apps/api/src/http/bonos.ts:10` · regla E3 R6 — El esquema `Dia` solo exige el formato `YYYY-MM-DD` y que la fecha exista en el calendario (líneas 12-16). No pone ningún límite superior. Por eso un `desde` entre `9999-12-03` y `9999-12-31` pasa la validación. Después `sumarDias` (`apps/api/src/domain/bonos.ts:34`) llega al año 10000, y `toISOString()` escribe ese año en formato ampliado (`+010000-01-…`). El `slice(0, 10)` corta mal y se guarda y devuelve en el 201 un `hasta` = `"+010000-01"`, que no es una fecha `YYYY-MM-DD`. Como tampoco hay horizonte, un mismo usuario puede encadenar unos 97 000 bonos sin solaparse hasta el año 9999. Cada contratación nueva lee todos sus bonos (`apps/api/src/application/bonos.ts:35`). **Esperado:** `desde` limitado a un horizonte fijado por escrito (en la épica o en un ADR) y `hasta` siempre una fecha `YYYY-MM-DD` válida. Un `desde` fuera de rango debe devolver 422 con `{ code, message }`.
2. [medio] `.claude/settings.json:60` — La lista `allow` global incluye `Bash(git diff*)`, y los agentes de solo lectura también lo tienen: `revisor` (`.claude/agents/revisor.md:5`) y `auditor-seguridad` (`.claude/agents/auditor-seguridad.md:5`) llevan `Bash(git diff *)`. El patrón admite dos formas peligrosas:
   - `git diff --output=<ruta>` escribe un fichero. Así se podría sobrescribir `.claude/settings.json`, que el `deny` solo protege frente a `Edit` (`settings.json:192`).
   - `git diff --no-index <a> <b>` lee cualquier fichero, también los que `Read(**/.env)` deniega (`settings.json:181`).

   El bloque `deny` (`settings.json:148-197`) no tiene ninguna regla para esas opciones. **Esperado:** un agente de solo lectura no puede escribir ficheros ni leer ficheros denegados a través de Bash. Para eso, el patrón se limita a los usos que necesita el procedimiento, o se añaden reglas `deny` explícitas para `--output` y `--no-index`.
3. [bajo] `apps/api/src/application/bonos.ts:37` · regla E3 R8 — La titularidad (R8, `NO_ES_TITULAR`, línea 39) se comprueba después de R6 y R7. Si u2 llama a `POST /usuarios/u1/bonos`, recibe `BONO_YA_ACTIVO` o `NO_ES_TITULAR` según u1 tenga o no un bono en esas fechas, y no se crea nada. Eso permite consultar las fechas de los bonos de otro usuario. Lo exige ADR-004 (`docs/decisiones.md:53`: si fallan varias reglas, se devuelve la primera de la tabla) y lo fija el test `apps/api/src/http/bonos.test.ts:71`. Sin autenticación (E0) no revela más de lo que ya se consigue suplantando `usuarioId`. **Esperado:** las reglas de permiso se evalúan antes que las de negocio, o ADR-004 deja escrita la excepción y el riesgo asumido mientras no haya login.
4. [bajo] `apps/api/src/http/bonos.ts:43` y `apps/api/src/http/cuenta.ts:28` · regla E3 R6, R8, R9 — El `:id` de la ruta se valida con `RegExp.test`, no con zod. ADR-004 pide zod (`docs/decisiones.md:55`), y así lo hacen `http/desbloqueo.ts:32` y `http/devolucion.ts:41`. Hoy el efecto es el mismo. **Esperado:** `params` validados con un esquema zod en los dos endpoints de la épica.
5. [bajo] `apps/api/src/http/devolucion.ts:59` · regla E3 R1 (ruta que cobra) — `estacionId as string` es una aserción de tipo sobre un dato del cliente. El `refine` de la línea 14 garantiza que existe, pero el tipo no lo refleja. **Esperado:** que el tipo de `estacionId` se estreche desde el esquema (por ejemplo, con una unión discriminada), sin `as`.
6. [bajo] `apps/api/src/http/bonos.test.ts:31` y `apps/api/src/http/cuenta.test.ts:54` · regla E3 R6, R8, R9 — Ningún test cubre los rechazos de validación de los dos endpoints de la épica: `tipo` fuera del enum, fecha imposible (`2026-02-30`), `usuarioId` ausente o mal formado (422 `PETICION_INVALIDA`) e `:id` con formato imposible (404 `NO_ENCONTRADO`). **Esperado:** cada rama de validación de `bonos.ts:39-47` y `cuenta.ts:24-32` tiene su test, que comprueba el estado y el cuerpo `{ code, message }`.

## Revisado
- Validación zod:
  - Alcance: US-12 a US-16. `http/bonos.ts`, `http/cuenta.ts`, la ruta de cobro `http/devolucion.ts`, `http/desbloqueo.ts` (R5), `application/{bonos,cuenta,bloqueo,devolucion,desbloqueo,reservas}.ts` y `domain/{tarifas,cobro,bonos,penalizacion,desbloqueo}.ts`.
  - `POST /usuarios/:id/bonos` (`bonos.ts:19-23`) valida `usuarioId` (regex de 1 a 20 caracteres), `tipo` (enum `BASICO`/`PLUS`) y `desde` (formato y fecha real). Un fallo devuelve 422 `PETICION_INVALIDA` con `{ code, message }` (`bonos.ts:39-41`).
  - `GET /usuarios/:id/cuenta` (`cuenta.ts:10`) valida `usuarioId` en la query. Un fallo devuelve 422.
  - Los campos desconocidos se descartan (`strip`), según la decisión documentada en E1.
  - No hay `any`. El único `as` sobre entrada del cliente es el del hallazgo 5.
  - El dominio de cobro no recibe datos del cliente: duraciones calculadas con el reloj del servidor (ADR-007) y filas de la base. Los importes son enteros en céntimos.
  - R8 se apoya en el `usuarioId` declarado por el cliente porque E0 deja fuera la autenticación (`docs/epicas/E0.md:37`). No es un hallazgo.
  - La anulación del cobro de E4 R7 es contrato de E4 y no se evalúa aquí.
- SQL preparado:
  - Todas las consultas de E3 usan `db.prepare` con `?`: `application/bonos.ts:29,35,42`, `cuenta.ts:20,31`, `bloqueo.ts:12`, `devolucion.ts:110,114,171-174,241-244`.
  - Las únicas plantillas dentro de SQL interpolan constantes o huecos `?` (`incidencias.ts:140-141,165` y `tareas.ts:59,145`) y no pertenecen a E3.
  - Los `db.exec` son SQL estático (`infra/db.ts:9,135,176,187`). La tabla `bono` tiene `CHECK` sobre `tipo` (`db.ts:82`).
  - Contratar un bono lee y escribe dentro de una transacción (`application/bonos.ts:34-50`). La devolución es síncrona con better-sqlite3 y no hay `await` entre la lectura y la escritura.
- Secretos y .env:
  - No hay ningún `.env*`, `*.pem`, `*.key`, `credentials*` ni `*.db` en el código rastreado.
  - No aparecen patrones `sk-`, `ghp_`, `AKIA` ni literales `password|secret|token`.
  - No existe `.env` local.
  - Existe `apps/api/data/bicicampus.db`, pero está en la ruta permitida y en `.gitignore`.
- npm audit: limpio, con 0 vulnerabilidades de cualquier severidad en producción y en desarrollo.
- Errores sin detalles internos:
  - El manejador global (`app.ts:65-76`) devuelve 500 `INTERNAL_ERROR` con mensaje fijo y deja el detalle solo en `console.error` (`app.ts:74`).
  - No hay `stack`, `err.message`, `e.message` ni `res.json(err)` en las respuestas.
  - Las rutas de E3 usan `enviarError` con mensajes literales (`bonos.ts:25-31`, `cuenta.ts:12-16`) y los códigos de la épica: `FECHA_NO_PERMITIDA` 422, `BONO_YA_ACTIVO` 409 y `NO_ES_TITULAR` 409 (`errores.ts:16,19,20`).
  - La web solo muestra `code` y `message` (`apps/web/src/comun.tsx:23`). No hay `dangerouslySetInnerHTML`.
  - Sigue abierto el hallazgo bajo de E1 en `app.ts:70` (los 413/415 de body-parser acaban en 500), que también afecta a `POST /bonos`. No se repite aquí.
- Permisos de .claude/agents/ y settings.json:
  - `git diff origin/main` y `git diff HEAD` sobre `.claude/settings.json` no dan salida.
  - HEAD es igual a `origin/main` (`fa706fd`), así que esa comparación solo detecta cambios locales. Para cubrir la épica también se comparó con `origin/publicar-e3` y `origin/estado-e1-cerrada`: no hay cambios en `settings.json`, `.claude/hooks/` ni `.github/workflows/`.
  - El único cambio local del worktree es `docs/plan/estado.md`.
  - `permissions.deny` está presente (`settings.json:148`).
  - `analista` tiene `Write`, justificado en `docs/sistema-agentes.md:40`. `revisor` y `auditor-seguridad` no tienen `Edit` ni `Write` y su Bash está restringido, salvo lo indicado en el hallazgo 2.
- No verificable:
  - No se ha comprobado si Claude Code bloquea por su cuenta `git diff --output` o `--no-index`. No se ejecutó porque escribiría o leería fuera del alcance de este agente.
  - El valor `"+010000-01"` del hallazgo 1 sale de leer el código y de cómo `Date.prototype.toISOString` escribe los años ampliados según ECMAScript. No se ejecutó.
  - No se ejecutaron los tests de la épica porque quedan fuera del papel del auditor.
