## Contexto

Tercera historia de CR2; amplía `domain/rebalanceo.ts` de US-23. Funciones puras con reloj inyectado (ADR-007).

## Decisiones

- **RECOGER**: una tarea por cada vehículo con `estado = FUERA_DE_ESTACION`; `estacionId = null`, `vehiculoId`, `prioridad = BAJA`.
- **RECARGAR**: una tarea por cada vehículo `tipo = PATINETE`, `estado = DISPONIBLE`, en estación y `bateria < 20` (valor límite: 20 no genera). Bicis (batería null) y patinetes `EN_USO` quedan fuera. `prioridad = BAJA`.
- **Idempotencia por vehículo (W5)**: no se crea si existe una tarea abierta (`PENDIENTE` o `ASIGNADA`) del mismo tipo y `vehiculoId`.
