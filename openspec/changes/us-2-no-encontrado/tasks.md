## 1. Test en rojo

- [ ] 1.1 [US-2] Test `[US-2] CA6` en `apps/api/src/http/estaciones-ficha.test.ts`: GET de ST-99 (inexistente) y ST-09 (inactiva) → 404 con `code: "NO_ENCONTRADO"` (ADR-004, ADR-009)

## 2. Implementación

- [ ] 2.1 [US-2] `http/estaciones.ts`: añadir `code: "NO_ENCONTRADO"` al cuerpo del 404 de `GET /api/estaciones/:id` (E1.R1)
