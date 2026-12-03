## Why

Historia técnica **[US-16] Bloquear al usuario tras dos excesos** (issue #44, épica E3, ADR-008): el uso reiterado fuera de plazo tiene consecuencias. Afecta al desbloqueo, que ya devuelve `USUARIO_BLOQUEADO` por E2 R3.

## What Changes

- El desbloqueo (`POST /api/vehiculos/:id/desbloquear`, US-5 y US-6) calcula el bloqueo del usuario con `bloqueoActivo(excesos, now)` (`domain/penalizacion.ts`) a partir de los préstamos `excedido` finalizados, y rechaza con 409 `USUARIO_BLOQUEADO` mientras dure.
- Un exceso suelto o dos separados más de 30 días no bloquean; el bloqueo dura hasta `segundo exceso + 7 días` (valores límite 09:59 y 10:01).
- Reglas cubiertas: E3 R5 (con E2 R3). Coherente con US-13 (`excedido` = más de 4 h) y con US-15 (`bloqueo.hasta`).

## Capabilities

### New Capabilities
- `bloqueo-por-excesos`: bloqueo del usuario por dos préstamos excedidos.

### Modified Capabilities
(ninguna: el desbloqueo es de US-5 y US-6, aún sin archivar)

## Fuera de alcance

El marcado de `excedido` (US-7 al devolver, US-8 por mantenimiento), el recargo (US-13) y «Mi cuenta» (US-15).

## Preguntas abiertas

- El instante de cada exceso es el `fin` del préstamo; los préstamos marcados por mantenimiento y todavía en curso no tienen `fin` y no cuentan hasta que se devuelvan.
- «2 en 30 días» en el límite exacto de 30 días no tiene criterio: `bloqueoActivo` excluye un exceso a exactamente 30 días del otro.
- Los criterios se prueban por HTTP (desbloquear) y exigen 201: dependen de que US-5 y US-6 estén implementadas.
- Dependencias: `sembrarE2`, tabla `prestamo` y `createApp({ db, ahora })` de US-6.
