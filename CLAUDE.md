# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Contexto del proyecto

Repo del equipo para el NTT DATA x UPV Agentic Engineering Hackathon. Lo que se evalúa es el **sistema de agentes** que construimos para desarrollar BiciCampus (60 %), no la aplicación (15 %). El producto **no puede contener IA**.

Antes de cambiar nada de reglas, requisitos o flujo, lee `.claude/hints/` (en especial `00-empieza-aqui.md`, `stack-y-estandares.md`, `metodologia-sdd.md` y `seguridad-y-permisos.md`).

- Las épicas (E0–E5, CR1, CR2) están en la wiki del evento. Se descargan íntegras a `docs/epicas/` y no se editan.
- Los requisitos cambian por *changes* de OpenSpec que modifican las specs existentes, no parcheando código.

## Comandos

Desde la raíz, con Node 22 LTS (`engines`: `>=22`; el CI usa 22):

```bash
npm install            # instala todo el monorepo (workspaces)
npm run dev            # API (3001) y web (5173) a la vez, con concurrently
npm test               # tests de todos los workspaces
npm run build          # build de todos los workspaces (tsc + vite build)
npm run seed           # crea/actualiza apps/api/data/bicicampus.db
npm run lint -w apps/web   # oxlint (solo la web tiene lint)
```

Un solo test (desde la raíz, pasando el fichero al workspace):

```bash
npm run test -w apps/api -- src/app.test.ts
npm run test -w apps/web -- src/App.test.tsx
```

Arrancar solo un lado: `npm run dev -w apps/api` o `npm run dev -w apps/web`.

## Arquitectura

**Monorepo con npm workspaces** (`apps/*`, `packages/*`; `packages/` aún no existe). Stack fijado por el hackathon: Node 22, TypeScript estricto, Express 5, SQLite con `better-sqlite3`, React + Vite, Vitest (y Supertest en la API).

**API (`apps/api`)**
- `src/app.ts` exporta `createApp()` y no abre puertos. `src/server.ts` lo arranca en el 3001. Esta separación es la que permite testear con Supertest sin levantar servidor; no la rompas al añadir rutas.
- Todas las rutas van bajo el prefijo `/api`.
- Base de datos: `apps/api/data/bicicampus.db` (git-ignored). El seed (`src/infra/seed.ts`) es el único punto que crea el esquema; por ahora solo tiene una tabla `_meta` de esqueleto.
- Estándar objetivo (aún sin implementar): reglas de negocio en funciones puras (`src/domain/`) con el reloj inyectable (`now: Date` como parámetro); validación de entrada con zod en cada endpoint; errores de negocio con HTTP 409/422 y cuerpo `{ code, message }`, usando los códigos que vienen en las épicas.

**Web (`apps/web`)**
- Vite sirve en el 5173 y tiene un proxy `/api` → `http://localhost:3001`. El frontend llama siempre a rutas relativas `/api/...`.
- Tests con Vitest en entorno `node` y `react-dom/server`; no hay jsdom ni Testing Library todavía.
- `tsconfig.app.json` tiene `strict: true`; `tsconfig.node.json` aún no.

**Tests**: un test por criterio de aceptación, con el id de la historia en el nombre, p. ej. `it('[US-12] CA2 …')`. Los tests de humo actuales (`src/app.test.ts`, `src/App.test.tsx`) no siguen ese formato porque no hay historias todavía.

**Specs y cambios**: OpenSpec con esquema `spec-driven`, en `openspec/` (`specs/` es la fuente de verdad, `changes/` las propuestas en curso, `changes/archive/` las cerradas). Los skills `openspec-*` están en `.claude/skills/`.

**Sistema de agentes**: el diseño completo (flujo por puertas humanas, scripts, skills y subagentes) está en `docs/sistema-agentes.md`. Léelo antes de crear o modificar agentes, skills o scripts. Principio: cada tarea va a la pieza más barata que la haga bien (script > skill > subagente), y las piezas se pasan rutas de fichero, nunca contenido. Aún no existen todas esas piezas; `.claude/agents/` y `.claude/commands/` solo tienen `setup.md` y READMEs.

## Reglas de dominio

- Importes en céntimos (enteros), nunca en coma flotante.
- La hora se inyecta como parámetro (`now: Date`); nunca se lee el reloj dentro de la regla. Zona horaria: `Europe/Madrid`. Los minutos se redondean hacia arriba.
- Errores `{ code, message }` con el código literal de la épica. `422` = petición inválida; `409` = choca con el estado actual.
- Si fallan varias reglas a la vez, se devuelve la primera de la tabla de la épica.

## Decisiones (ADR)

Las decisiones de arquitectura, límites y gestión de errores están en `docs/decisiones.md`. Consúltalo cuando tengas que tocar dependencias, presupuesto, iteraciones, manejo de errores o elección de modelos, y actualízalo si cambias una decisión.

## Git y permisos

- Trabajo por rama: `main` debe estar siempre en verde. Una rama por historia o change (`us-7-reportar-incidencia`).
- Cambios a `main` vía PR con CI en verde. No hagas push ni fusiones sin que el usuario lo pida.
- `.claude/settings.json`, `.claude/hooks/**`, `.github/workflows/**` y `.git/**` están protegidos: no los edites. Los ajustes personales van en `.claude/settings.local.json`.
- Nunca commitees `.env`, claves ni la base de datos.
