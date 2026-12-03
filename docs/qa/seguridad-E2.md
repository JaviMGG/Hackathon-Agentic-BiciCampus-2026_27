VEREDICTO: APROBADO
Épica: E2 (incluye CR1) · npm audit: 0 vulnerabilidades (crítica 0, alta 0, moderada 0, baja 0, info 0; 76 dependencias de producción, 202 de desarrollo)

## Hallazgos
1. [medio] `apps/api/src/http/recoger.ts:36` · regla CR1 C7: `req.params.id` llega a `recogerVehiculo` sin pasar por zod. Solo se valida el cuerpo (líneas 10-13 y 29). Es el único endpoint de E2/CR1 cuyo parámetro de ruta no tiene formato ni longitud acotados, lo que incumple ADR-004 («validación de entrada con zod en cada endpoint»). El `design.md` de US-11 tampoco lo cubre: solo habla del cuerpo. Hoy no hay inyección porque la consulta es preparada (`application/recogida.ts:36`), pero cualquier cadena del cliente llega a la base. **Esperado:** validar `:id` con zod y el mismo formato que el resto de rutas (`^[A-Za-z0-9-]{1,20}$`) antes de entrar en la aplicación. Debe mantenerse el orden documentado (cuerpo → rol → vehículo inexistente): un id con formato imposible da `ROL_NO_AUTORIZADO` a quien no es OPERARIO y 404 `NO_ENCONTRADO` al OPERARIO.
2. [bajo] `apps/api/src/http/devolucion.ts:59` · regla E2 R8 / CR1 C2: `estacionId as string` fuerza el tipo de un dato que manda el cliente. Hoy lo garantiza el `refine` de la línea 14, pero si el esquema cambia el compilador no avisará y llegará `undefined` a `devolverVehiculo`. **Esperado:** que el propio esquema estreche el tipo (estación o zona, p. ej. con una unión de zod), sin un `as` sobre entrada del cliente.
3. [bajo] `apps/api/src/application/devolucion.ts:136-181` y `:200-251` · reglas E2 R9–R10, CR1 C6, ADR-011: las dos devoluciones leen el préstamo, la ocupación de la estación y el recuento de devoluciones libres fuera de `db.transaction`. Además, el `UPDATE prestamo` (líneas 170-174 y 240-244) no repite la condición `estado = 'EN_CURSO'`. Hoy no es explotable: better-sqlite3 es síncrono y el handler no tiene `await`, así que dos peticiones no se intercalan en un mismo proceso. Aun así, tres invariantes dependen de ese detalle: la guarda de ADR-011 (no cerrar dos veces un préstamo), la capacidad de R9 y el tope de C6. Reservar, desbloquear, recoger y el mantenimiento sí leen, validan y escriben en la misma transacción. **Esperado:** lectura, validación y escritura en una sola transacción, con un `UPDATE` condicionado a `EN_CURSO` cuyo `changes` se compruebe.
4. [bajo] `apps/api/src/app.ts:70`: hallazgo heredado de `docs/qa/seguridad-E1.md` que sigue pendiente. El manejador solo traduce `entity.parse.failed`. Los demás errores 4xx de `express.json()` (`entity.too.large` 413, `encoding.unsupported` y `charset.unsupported` 415) acaban en 500 `INTERNAL_ERROR` y se registran con `console.error` como fallo del servidor. Afecta a reservar, desbloquear y devolver (E2) y a `POST /zonas` y `POST /vehiculos/:id/recoger` (CR1). No filtra detalles internos. **Esperado:** responder esos casos con su 4xx (o 422 `PETICION_INVALIDA`) y `{ code, message }`, y dejar el 500 y el log de error solo para lo imprevisto.

## Revisado
- **Validación zod:**
  - `POST /vehiculos/:id/reservar` (`http/reservas.ts:8-9,26-36`), `POST /vehiculos/:id/desbloquear` (`http/desbloqueo.ts:8-9,27-37`) y `POST /prestamos/:id/devolver` (`http/devolucion.ts:9-14,36-45`) validan cuerpo y parámetro antes de llegar al dominio.
  - Los ids usan regex acotada: `^[A-Za-z0-9-]{1,20}$`, y 1–64 caracteres para el préstamo. El `refine` exige exactamente uno de `estacionId`/`zonaId` (CR1 C2).
  - Un fallo de cuerpo devuelve 422 `PETICION_INVALIDA`. Un id con formato imposible devuelve 404 `NO_ENCONTRADO` (ADR-009, mismo criterio aceptado en E1). Los campos extra se descartan (`strip`, decisión documentada en E1).
  - `POST /zonas` (`http/zonas.ts:8-12`): enum cerrado `LIBRE|PROHIBIDA` y nombre recortado de 1 a 100 caracteres. `GET /vehiculos` admite el filtro `estado` de CR1 C8 con enum cerrado (`http/vehiculos.ts:14`). `POST /mantenimiento/ejecutar` y `GET /zonas` no leen entrada.
  - Las únicas excepciones son los hallazgos 1 y 2.
  - `usuarioId` llega en el cuerpo sin autenticación porque E0 la deja fuera de alcance (`docs/epicas/E0.md:37`). Por tanto R7, C1 (GESTOR) y C7 (OPERARIO) se apoyan en un usuario que declara el cliente. Es un riesgo que acepta el contrato, no un hallazgo. Un usuario inexistente devuelve 422.
- **SQL preparado:**
  - Todas las consultas de E2/CR1 usan `db.prepare` con `?` (`application/reservas.ts`, `desbloqueo.ts`, `devolucion.ts`, `mantenimiento.ts`, `recogida.ts`, `zonas.ts`, `bloqueo.ts`, `vehiculos.ts`).
  - Las plantillas `${}` dentro de SQL (`incidencias.ts:140,141,165` y `tareas.ts:59,77,125,145`, fuera de E2) solo interpolan constantes de columnas o listas de `?`.
  - Los `db.exec` de `infra/db.ts:9,135,176,187` son SQL estático.
  - El código `BC-XXXX` sale de `crypto.randomInt` (`desbloqueo.ts:28`), y los ids de préstamo y reserva de `randomUUID`.
- **Secretos y .env:**
  - Ningún `.env*`, `*.pem`, `*.key` ni `credentials*` en el árbol.
  - El único `*.db` es `apps/api/data/bicicampus.db`, en la ubicación permitida e ignorado por `.gitignore:8,10`.
  - Sin patrones `sk-`, `ghp_` ni `AKIA`, ni literales `password|secret|token` en `apps/`, `scripts/` ni `.claude/`.
- **npm audit:** limpio, sin vulnerabilidades en producción ni en desarrollo.
- **Errores sin detalles internos:**
  - No hay `.stack`, `err.message`, `e.message` ni `res.json(err)` en `apps/api`. El único `error.message` está en `apps/web/src/comun.tsx:23`: muestra el `message` de la API en React, que lo escapa.
  - Todas las rutas de E2/CR1 responden con `enviarError` (`http/errores.ts:38`) y mensajes fijos por código. Los códigos de E2 y CR1 coinciden con ADR-004 (`errores.ts:10-30`, `decisiones.md:62-81`); los HTTP de CR1 siguen marcados como pendientes de confirmar con un coach.
  - Lo imprevisto devuelve 500 `INTERNAL_ERROR` sin detalles (`app.ts:74-75`).
  - El cliente no puede controlar el reloj (`server.ts:17`, `application/reloj.ts:2`). El mantenimiento no tiene cuerpo y es idempotente (`application/mantenimiento.ts:20-35`).
- **Permisos de .claude/agents/ y settings.json:**
  - `git diff origin/main -- .claude/settings.json` y `git diff HEAD -- .claude/settings.json` no muestran cambios, y `permissions.deny` está presente (`settings.json:148`).
  - `.claude/hooks/` (`budget.js`) y `.github/workflows/` (`ci.yml`) no tienen cambios respecto a `origin/main`.
  - Agentes: `revisor` y `auditor-seguridad` tienen Bash restringido y no tienen Edit ni Write. `analista` tiene `Write`, justificado en `docs/sistema-agentes.md:40`.
  - `git diff origin/main --stat` solo muestra `docs/plan/estado.md` (cambio local sin commitear). No hay código ni configuración modificados en el worktree.
- **No verificable:**
  - La rama `estado-cierre` es igual a `origin/main`, así que la comparación con `origin/main` solo confirma que el worktree no altera `settings.json`, `hooks/` ni `workflows/`. No detecta cambios ya fusionados en main durante la épica.
  - `.git/` no se puede comparar con `git diff`: en este worktree es un fichero puntero.
  - No ejecuté tests porque queda fuera de mi papel; todo lo anterior lo verifiqué leyendo el código.
