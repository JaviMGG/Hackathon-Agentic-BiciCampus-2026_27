## Why

Historia **[US-14] Contratar un bono** (issue #42, épica E3): el USUARIO contrata un bono BASICO o PLUS con fecha de inicio y lo disfruta 30 días.

## What Changes

- Nuevo endpoint `POST /api/usuarios/:id/bonos` con `{ usuarioId, tipo, desde }`; 201 con `{ bono: { id, usuarioId, tipo, desde, hasta } }`.
- Reglas E3 R6 (`desde` ≥ hoy, 30 días), R7 (sin solapes) y R8 (solo el titular).
- Errores: `FECHA_NO_PERMITIDA` (422), `BONO_YA_ACTIVO` (409), `NO_ES_TITULAR` (409); si fallan varios, el primero de la tabla (R6, R7, R8).
- Nueva tabla `bono(id, usuario_id, tipo, desde, hasta)`.

## Capabilities

### New Capabilities
- `contratar-bono`: contratación de bonos con validación de fecha, solape y titularidad.

### Modified Capabilities
(ninguna)

## Fuera de alcance

La aplicación del bono al cobro (US-12) y «Mi cuenta» (US-15).

## Preguntas abiertas

- Tipo del bono: la épica usa `BONO_BASICO`/`BONO_PLUS` en las tarifas y `BASICO`/`PLUS` en el diccionario; se toma el diccionario (como el dominio existente `bonos.ts`). Confirmar con el coach.
- Orden de comprobación: la tabla de E3 pone R6, R7 y R8; se sigue esa para «la primera de la tabla» (CA6), aunque lo habitual sería comprobar la titularidad primero.
- La identidad es `usuarioId` en el cuerpo (sin login, E0), igual que US-6.
- Dependencias: `sembrarE2` (tabla `usuario`, u1–u5) y `createApp({ db, ahora })` de US-6; la regla pura `contratarBono` ya existe en `domain/bonos.ts`.
