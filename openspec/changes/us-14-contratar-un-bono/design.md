## Contexto

`domain/bonos.ts` ya tiene `contratarBono(bonos, { tipo, desde }, now)` con R6 y R7. Falta la capa HTTP y la persistencia. Capas http → application → domain → infra (ADR-007); reloj `createApp({ db, ahora })`, como US-6.

## Decisiones

- **`http/bonos.ts`**: `POST /usuarios/:id/bonos`, cuerpo validado con zod (`usuarioId`, `tipo` en `BASICO | PLUS`, `desde` `YYYY-MM-DD`); cuerpo inválido → 422 `PETICION_INVALIDA` (ADR-009).
- **Orden**: `contratarBono` (R6 y R7) y después titularidad (R8); para cumplir «primera de la tabla» se comprueba en el orden R6, R7, R8.
- **Esquema**: `bono(id, usuario_id, tipo, desde, hasta)` en `infra/db.ts`; el test siembra bonos directamente.
- Un bono caducado también cuenta para el solape si su rango se cruza (`contratarBono` ya lo hace).
