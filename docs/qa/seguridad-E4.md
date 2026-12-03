VEREDICTO: APROBADO
Épica: E4 (+ CR2) · npm audit: 0 vulnerabilidades (info 0, low 0, moderate 0, high 0, critical 0; 277 dependencias: 76 de producción, 202 de desarrollo, 94 opcionales)

## Hallazgos
1. [medio] `apps/api/src/http/tareas.ts:56` · regla CR2 W6–W7. `GET /tareas` valida con zod el formato de `usuarioId`, pero luego no lo usa: llama a `consultarColaTareas(db)` sin usuario (`apps/api/src/application/tareas.ts:54-56`, comentario «no se filtra por rol»). Cualquier cliente obtiene la cola completa del operario: estaciones, vehículos y `asignadaA` con los ids de los operarios. Basta un id bien formado, aunque el usuario no exista (`u999`). Es justo lo contrario de lo que se hace en la cola de incidencias (E4 R8) y en el resto de endpoints con `usuarioId`, que devuelven `PETICION_INVALIDA` si el usuario no existe (ADR-009). **Esperado:** un `usuarioId` inexistente da 422 `PETICION_INVALIDA`. Además, la cola de tareas se limita al `OPERARIO` con `ROL_NO_AUTORIZADO` (el código ya existe en CR2 W7), igual que E4 R8. Como CR2 no lo define (nota final de `docs/historias/CR2.md`), la decisión se recoge en un ADR.
2. [bajo] `apps/api/src/http/rebalanceo.ts:9` · regla CR2 W1. `POST /rebalanceo` no pide ninguna identificación. Cualquier cliente que llegue a la API puede crear tareas y pasar tareas `PENDIENTE` a `CANCELADA`. Hoy no tiene impacto demostrable: el proceso es idempotente (W5), respeta el horario con el reloj inyectado (W1), solo aplica las reglas y el servidor escucha en `127.0.0.1` (`apps/api/src/server.ts:10`). **Esperado:** exigir un `usuarioId` validado con rol `OPERARIO` o `GESTOR` (`ROL_NO_AUTORIZADO` en otro caso), o dejar documentado en un ADR que es un endpoint de sistema sin control de rol.
3. [bajo] `apps/api/src/http/mantenimiento.ts:10` · regla E2 R6 / E2 R12. `POST /mantenimiento/ejecutar` tiene el mismo problema: sin identificación, cualquiera caduca reservas y marca préstamos excedidos. El efecto es idempotente y depende solo del reloj (`apps/api/src/application/mantenimiento.ts:11-14`). **Esperado:** el mismo criterio que en el hallazgo 2: rol exigido o decisión documentada en un ADR.
4. [bajo] `apps/api/src/http/tareas.ts:29` · regla CR2 W8–W9. `vehiculoIds` es `z.array(Id)` sin tope de longitud. Cada id provoca un `SELECT` (`apps/api/src/application/tareas.ts:196-199`) antes de que `validarMovimiento` rechace la petición por capacidad o disponibilidad. Con el límite por defecto de `express.json` (100 kB) caben unos 4.000 ids por petición. **Esperado:** acotar la lista en zod con `.max(n)`, donde n sea coherente con la mayor capacidad de estación (16). Si se supera, 422 `PETICION_INVALIDA`.
5. [bajo] `apps/api/src/app.ts:70` · regla E4 R1 / CR2 W8. El manejador global solo distingue `entity.parse.failed`. El resto de errores de `express.json()` llegan con su 4xx: `entity.too.large` (413), `encoding.unsupported` y `charset.unsupported` (415). Todos acaban en 500 `INTERNAL_ERROR` y se registran con `console.error` (`app.ts:74-75`). Ahora se alcanza desde los cuerpos de E4 y CR2: una `descripcion` de más de 100 kB recibe 500 en lugar de un 4xx, y lo mismo una lista `vehiculoIds` muy grande. No filtra nada: el cuerpo sigue siendo `{ code, message }` genérico. Es el hallazgo bajo que quedó pendiente en `docs/qa/seguridad-E1.md`. **Esperado:** si `err.status` es un 4xx de body-parser, responder ese estado (o 422 `PETICION_INVALIDA`) con `{ code, message }`, y dejar el 500 y el log para lo imprevisto.

## Revisado
- **Validación zod:** cada endpoint del alcance valida con zod antes del dominio. Un fallo da 422 `PETICION_INVALIDA` mediante `enviarError` (`apps/api/src/http/errores.ts:7`).
  - `POST /vehiculos/:id/incidencias` (`http/incidencias.ts:12-16`): `usuarioId` con regex `[A-Za-z0-9-]{1,20}`, `tipo` con enum cerrado y el id del vehículo con regex (`:62`, si falla, 404). `descripcion` es `z.string().optional().catch(undefined)` a propósito: el rango de 5 a 200 caracteres (en puntos de código, tras `trim`) lo comprueba el dominio antes de escribir (`domain/incidencias.ts:47-51`), para devolver `DESCRIPCION_INVALIDA` (E4 R1, ADR-009).
  - `GET /incidencias` (`:19-22`): `usuarioId` y `estado` con enum.
  - `PATCH /incidencias/:id` (`:30-34`): id de 1 a 64 caracteres y `estado` con enum.
  - `GET /panel` (`http/panel.ts:8`).
  - `GET /tareas`, `POST /tareas/:id/tomar` y `POST /tareas/:id/completar` (`http/tareas.ts:8-34`): ids con regex y `vehiculoIds` sin repetir mediante `refine`. Falta el tope de longitud (hallazgo 4).
  - `POST /rebalanceo` y `POST /mantenimiento/ejecutar`: no leen entrada.
  - No hay `any` ni `as` sobre entrada del cliente. Los `as` del código se aplican a filas de SQLite.
  - Los objetos zod están en modo `strip`: los campos extra se descartan y no llegan al dominio. Es la convención documentada en la auditoría de E1 (`http/vehiculos.ts:7`).
  - Roles: se leen de la tabla `usuario`. Cola y cambio de estado de incidencias solo para `OPERARIO` (`application/incidencias.ts:134-136,161-163`). Panel solo para `GESTOR` (`application/panel.ts:9-11`, `domain/panel.ts:36-37`). Tomar una tarea exige rol y cupo (`domain/tareas.ts:57-59`). Solo completa una tarea el operario que la tiene asignada (`domain/tareas.ts:67-69`).
  - El `usuarioId` lo declara el propio cliente: la autenticación real queda fuera de alcance por `docs/epicas/E0.md:37`. No se trata como hallazgo.
- **SQL preparado:** todo pasa por `db.prepare` con parámetros `?`. Las únicas plantillas interpolan constantes (`COLUMNAS_INCIDENCIA` en `application/incidencias.ts:106`, `COLUMNAS_TAREA` en `application/tareas.ts:35`) o marcadores `?` generados (`application/tareas.ts:57-59,145`). Los `db.exec` son SQL estático (`infra/db.ts:9,135,176,187`). Las escrituras van en transacción: `application/incidencias.ts:70-89,190-194`, `application/tareas.ts:76-90,124-138`, `application/rebalanceo.ts:15-50` y `application/mantenimiento.ts:16-43`. El `UPDATE` de tomar repite la guarda `estado = 'PENDIENTE'` (`application/tareas.ts:85`).
- **Secretos y .env:** no hay ningún `.env*`, `*.pem`, `*.key` ni `credentials*`. El único `*.db` es `apps/api/data/bicicampus.db`, en la ruta permitida e ignorada por git (`.gitignore:8,10`). Tampoco aparecen patrones `sk-`, `ghp_`, `AKIA`, `github_pat_`, `-----BEGIN` ni literales `password|secret|token|api_key` fuera de `node_modules`.
- **npm audit:** ejecutado en la raíz. 0 vulnerabilidades en todas las severidades.
- **Errores sin detalles internos:**
  - El manejador global (`app.ts:65-76`) devuelve 500 `INTERNAL_ERROR` con mensaje fijo, sin traza, SQL ni rutas. El detalle va al log. El JSON mal formado da 422.
  - En `apps/` no aparecen `.stack`, `err.message`, `e.message` ni `res.json(err)`. El único `error.message` (`apps/web/src/comun.tsx:23`) muestra el `message` del cuerpo `{ code, message }` que devuelve la API.
  - Códigos de negocio:
    - E4: `DESCRIPCION_INVALIDA`, `TIPO_NO_APLICABLE`, `INCIDENCIA_DUPLICADA`, `LIMITE_INCIDENCIAS`, `ROL_NO_AUTORIZADO`, `TRANSICION_INVALIDA`.
    - CR2: `ROL_NO_AUTORIZADO`, `CUPO_OPERARIO`, `VEHICULOS_INSUFICIENTES`, `VEHICULO_NO_DISPONIBLE`, `ESTACION_LLENA`.
    - Se reutilizan `ESTACION_NO_OPERATIVA` (E2 R8) y `NO_ENCONTRADO`/`PETICION_INVALIDA` (ADR-009).

    Todos están en el mapa de `http/errores.ts:6-34`, con mensajes literales y sin datos internos.
  - En el frontend, React escapa `descripcion` (`apps/web/src/VistaOperario.tsx:95`). No hay `dangerouslySetInnerHTML` ni `innerHTML`, y los ids de las rutas pasan por `encodeURIComponent` (`apps/web/src/api.ts:224`).
- **Permisos de .claude/agents/ y settings.json:**
  - `git diff origin/main -- .claude/settings.json` y `git diff HEAD -- .claude/settings.json` no muestran nada.
  - `.claude/hooks/` y `.github/workflows/` tampoco tienen cambios frente a `origin/main` ni frente a `HEAD`.
  - `permissions.deny` está presente (`settings.json:148`) e incluye `Edit` de `settings.json`, `hooks/`, `workflows/` y `.git/`.
  - `auditor-seguridad` y `revisor` no tienen `Edit` ni `Write` y su Bash está restringido. `analista` tiene `Write`, justificado en `docs/sistema-agentes.md:40`.
  - El árbol de trabajo solo tiene un cambio local, `docs/plan/estado.md`, fuera de las rutas protegidas.
- **No verificable:**
  - `.git/` no se puede comparar con `git diff`.
  - El comportamiento 413/415 → 500 del hallazgo 5 se ha deducido leyendo el código (límite por defecto de `express.json` en Express 5). No se ha ejecutado.
  - No se ejecutaron tests ni se arrancó la app, porque queda fuera del papel del auditor.
