## Contexto

Escritura sobre la tabla `incidencia` de US-17, con la misma semilla `sembrarE4` que US-19 y los usuarios de `sembrarE2` (u1 USUARIO, u4 OPERARIO, u5 GESTOR). Capas http → application → domain → infra (ADR-007).

## Decisiones

- **`domain/incidencias.ts`**: `validarTransicion(actual, nueva)` pura con la tabla `ABIERTA→EN_REPARACION`, `EN_REPARACION→RESUELTA`; devuelve `TRANSICION_INVALIDA` en cualquier otro caso.
- **Orden de comprobación**: rol (`ROL_NO_AUTORIZADO`) y después transición (`TRANSICION_INVALIDA`), como en la tabla de la épica.
- **`http/incidencias.ts`**: `PATCH /incidencias/:id`, cuerpo validado con zod; éxito 200 con la incidencia.
- US-21 extiende esta misma operación con los efectos de `RESUELTA`; no se duplica.
