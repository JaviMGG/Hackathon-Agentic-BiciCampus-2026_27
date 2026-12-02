# Auditoría de seguridad — Épica E1

VEREDICTO: RECHAZADO
Épica: E1 (US-1, US-2, US-3) · npm audit: 0 vulnerabilidades (info 0, low 0, moderate 0, high 0, critical 0; 76 dependencias de producción, 202 de desarrollo)

## Hallazgos

1. **[alto]** `apps/api/src/app.ts:15` · ADR-004 (afecta a todos los endpoints de E1: R1–R7).
   La app no tiene middleware de errores. Cualquier excepción cae en el manejador por defecto de
   Express 5 (`finalhandler`), que toma `process.env.NODE_ENV || 'development'`
   (`node_modules/finalhandler/index.js:73`) y, si no es `production`, responde con `err.stack` en HTML
   (`:160-162`). Ni `apps/api/src/server.ts` ni los scripts `dev`/`start` de `apps/api/package.json:7,9`
   fijan `NODE_ENV`.
   Explotable sin autenticación: un `GET /api/vehiculos` o `GET /api/estaciones` con
   `Content-Type: application/json` y cuerpo mal formado hace fallar `express.json()`; la respuesta es un
   400 en HTML con la traza completa y las rutas absolutas del servidor. Un error de SQLite en
   `application/estaciones.ts` o `vehiculos.ts` (base bloqueada o corrupta) devuelve un 500 con la misma
   traza y el mensaje de SQL.
   **Esperado:** `createApp()` registra al final un manejador de errores de 4 argumentos que escribe el
   detalle en el log del servidor y responde siempre JSON `{ code, message }` sin stack, SQL ni rutas:
   500 `INTERNAL_ERROR` para lo imprevisto y 422 `PETICION_INVALIDA` (ADR-009) para cuerpo JSON mal
   formado, con cualquier valor de `NODE_ENV`.

2. **[bajo]** `apps/api/src/http/vehiculos.ts:7` · E1 R5.
   El esquema `Consulta` usa `z.object` sin `.strict()`: los parámetros de query desconocidos se
   descartan en silencio. Sin impacto demostrable (`.strip()` impide que lleguen al dominio).
   **Esperado:** decidir entre `.strict()` (422 `PETICION_INVALIDA`) y `strip`, y documentar la decisión.

3. **[bajo]** `apps/api/src/app.ts:13`.
   No se desactiva la cabecera `X-Powered-By: Express`.
   **Esperado:** `app.disable('x-powered-by')`.

4. **[bajo]** `apps/api/src/server.ts:14`.
   `listen(PORT)` no indica host: la API escucha en todas las interfaces aunque solo se use en local
   a través del proxy de Vite.
   **Esperado:** enlazar a `127.0.0.1` salvo necesidad documentada.

## Revisado

- **Validación zod:** `GET /api/estaciones/:id` valida `params.id` (`http/estaciones.ts:7,17`); formato
  inválido da 404 `NO_ENCONTRADO` (ADR-009). `GET /api/vehiculos` valida toda la query
  (`http/vehiculos.ts:7-13`): `tipo` y `estado` enums cerrados, `estacionId` con regex acotada,
  `soloDisponibles` solo `true`/`false`, `bateriaMin` entero 0–100. Valor repetido o array falla con 422
  `PETICION_INVALIDA`. `GET /api/estaciones` no recibe entrada. Sin `any` ni `as` sobre entrada del
  cliente; los `as` de `application/*.ts` tipan filas de BD.
- **SQL preparado:** todas las consultas de `application/estaciones.ts` y `vehiculos.ts` usan
  `db.prepare`; la única con dato del cliente (`WHERE id = ?`, `estaciones.ts:33,39`) va parametrizada.
  Los `db.exec` de `infra/db.ts:9,67` solo contienen SQL estático. El seed inserta con `?`.
- **Secretos y .env:** ningún `.env*`, `*.pem`, `*.key`, `credentials*` ni `*.db` rastreado
  (`git ls-files`). `apps/api/data/bicicampus.db` existe en local, fuera del control de versiones.
  Sin patrones de token (`sk-`, `ghp_`, `AKIA`) ni literales `password|secret|token`.
- **npm audit:** ejecutado en la raíz, limpio.
- **Errores sin detalles internos:** en las rutas de E1 no aparecen `stack`, `err.message` ni
  `res.json(err)`; los cuerpos de error son literales `{ code, message }`. El fallo es la falta de
  manejador global (hallazgo 1).
- **Permisos de `.claude/`:** `git diff main` y `git diff HEAD` sobre `.claude/settings.json`,
  `.claude/hooks/` y `.github/workflows/` sin cambios. `settings.json` tiene `permissions.deny` que
  cubre Edit sobre settings, hooks, workflows y `.git`. `revisor` y `auditor-seguridad` tienen Bash
  restringido (`git diff *`, `npm audit *`) y sin Edit ni Write. `analista` tiene `Write`, justificado
  en `docs/sistema-agentes.md:40`. Ningún agente tiene `Bash` sin restringir ni `NotebookEdit`.
- **Frontend:** `apps/web/src/App.tsx` es una shell estática, sin llamadas a la API ni entrada de
  usuario.

## No verificable

- El hallazgo 1 se deduce del código de `finalhandler`; no se arrancó la API para reproducirlo.
