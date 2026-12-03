# Auditoría de seguridad — Épica E1

VEREDICTO: APROBADO
Épica: E1 (US-1, US-2, US-3) · npm audit: 0 vulnerabilidades (76 dependencias de producción, 202 de desarrollo)

## Historial

- **1.ª vuelta: RECHAZADO.** Cuatro hallazgos:
  1. [alto] `app.ts` sin manejador global de errores: Express 5 devolvía la traza completa fuera de
     `production` (JSON mal formado o error de SQLite). Incumplía ADR-004.
  2. [bajo] El esquema de query de `GET /vehiculos` no decidía qué hacer con parámetros desconocidos.
  3. [bajo] Cabecera `X-Powered-By: Express` activa.
  4. [bajo] `listen(PORT)` en todas las interfaces.
- **Correcciones** (rama `fix/e1-manejador-errores`, commits `9511042` y `848ffba`):
  1. Manejador global: JSON mal formado -> 422 `PETICION_INVALIDA` (ADR-009); error imprevisto ->
     500 `INTERNAL_ERROR` sin detalles, con el detalle en el log (ADR-004). Tests `[SEG-E1]` en `app.test.ts`.
  2. Decisión documentada: se ignoran los parámetros desconocidos (`strip`).
  3. `app.disable('x-powered-by')`, con test.
  4. `HOST` por defecto `127.0.0.1`; el proxy de Vite apunta a `127.0.0.1:3001`.
- **2.ª vuelta: APROBADO.**

## Hallazgos (2.ª vuelta)

1. **[bajo]** `apps/api/src/app.ts:40` — el manejador solo distingue `entity.parse.failed`. Otros errores
   de `express.json()` que ya traen su estado (`entity.too.large` 413, `encoding.unsupported` 415,
   `charset.unsupported` 415) acaban en 500 `INTERNAL_ERROR` y se registran en el log como fallo del
   servidor. No filtran nada, pero el código de estado engaña al cliente y ensucia el log.
   **Esperado:** si `err.status` es un 4xx de body-parser, devolver ese estado (o 422 `PETICION_INVALIDA`)
   con `{ code, message }`; reservar 500 y `console.error` para lo imprevisto.
   *No bloquea la aprobación. Pendiente.*

## Revisado

- **Hallazgos de la 1.ª vuelta:** H1 corregido (`app.ts:28` registra el manejador tras las rutas; mensaje
  fijo, sin traza, SQL ni rutas; no depende de `NODE_ENV`; si ya se enviaron cabeceras, `next(err)`),
  cubierto por `app.test.ts:16` y `:28`. H2 resuelto con decisión documentada
  (`http/vehiculos.ts:7-8`). H3 corregido (`app.ts:14`, test `app.test.ts:42`). H4 corregido
  (`server.ts:9,16`; `vite.config.ts` coherente).
- **Validación zod:** sin cambios. Enums cerrados, `estacionId` con regex acotada, `bateriaMin` entero
  0–100; fallo -> 422 `PETICION_INVALIDA`. `estaciones.ts:7` valida el id y responde 404
  `NO_ENCONTRADO` (ADR-009). Sin `any` ni `as` sobre entrada del cliente.
- **SQL preparado:** todo con `db.prepare`; el único dato del cliente va con `?`
  (`estaciones.ts:33,39`). Los `db.exec` de `infra/db.ts:9,67` son SQL estático. El diff no toca SQL.
- **Secretos y .env:** ningún `.env*`, `*.pem`, `*.key`, `credentials*` ni `*.db` rastreado; sin patrones
  `sk-`, `ghp_`, `AKIA` ni literales `password|secret|token`.
- **npm audit:** limpio.
- **Errores sin detalles internos:** sin `.stack`, `err.message`, `e.message` ni `res.json(err)` en
  `apps/`. Las rutas inexistentes siguen en el 404 por defecto de Express («Cannot GET …»), sin traza.
- **Permisos de `.claude/`:** `settings.json`, `hooks/` y `.github/workflows/` sin cambios;
  `permissions.deny` presente (`settings.json:148`). `revisor` y `auditor-seguridad` con Bash restringido
  y sin Edit ni Write; `analista` con `Write` justificado en `docs/sistema-agentes.md`.
- **Alcance del diff** (`origin/main..HEAD`): `app.ts`, `app.test.ts`, `http/vehiculos.ts`, `server.ts`,
  `vite.config.ts` y este informe. Sin riesgos nuevos.

## No verificable

- El auditor no ejecutó los tests `[SEG-E1]` (fuera de su papel); verificó el manejador leyendo el código.
