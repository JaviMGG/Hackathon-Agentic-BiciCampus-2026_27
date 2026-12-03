## Contexto

Historia pequeña de CR1 con permisos por rol. La tabla `zona` y su semilla ya existen en `infra/db.ts` (`sembrarE1`). Falta la tabla `usuario` con roles, que comparte con US-6. Capas http → application → domain → infra (ADR-007); sin reloj.

## Decisiones

- **Endpoints**: `POST /api/zonas` con `{ usuarioId, nombre, tipo }` validado con zod, y `GET /api/zonas`. La lista va ordenada por id.
- **`domain/zonas.ts`**: funciones puras. `puedeCrearZona(rol)` es `true` solo para `GESTOR`; `siguienteIdZona(ids)` devuelve el siguiente `Z-NN` libre con dos dígitos (con `Z-01..Z-03`, devuelve `Z-04`).
- **Orden de comprobación**: cuerpo (422 `PETICION_INVALIDA`, incluye usuario inexistente) → rol (409 `ROL_NO_AUTORIZADO`) → alta. Por eso un USUARIO con un cuerpo válido recibe 409 (CA2, CA5) y uno con un cuerpo inválido, 422.
- **`application/zonas.ts`**: lee el usuario y sus roles; en una transacción calcula el id y hace el `INSERT` en `zona`.
- **Esquema**: `usuario(id, nombre, rol)` con `rol` en `USUARIO | OPERARIO | GESTOR`, sembrado por `sembrarE2` con los cinco usuarios de E0 (u1–u5). `zona` no cambia.
- **Respuesta**: la zona creada `{ id, nombre, tipo }`; la lista es un array de zonas.

## Riesgos

- Si US-6 se fusiona con una `usuario` o una `sembrarE2` distintas, hay que alinear (ver propuesta).
- Un nombre repetido se acepta, porque la épica no lo prohíbe.
