## Contexto

Segunda historia de CR2; amplía `domain/rebalanceo.ts` de US-23. Funciones puras con el reloj inyectado (ADR-007).

## Decisiones

- **`domain/rebalanceo.ts`**: `necesitaReponer(capacidad, reservables)` ⇒ `reservables < 0,25 × capacidad` (sin redondear; se compara `4 × reservables < capacidad`); `cantidadReponer = ⌈0,5 × capacidad⌉ − reservables`. `necesitaRetirar` ⇒ `docksLibres < 0,10 × capacidad` (`10 × docksLibres < capacidad`); `cantidadRetirar = ⌈0,25 × capacidad⌉ − docksLibres`.
- **Prioridad (W6)**: `ALTA` si `reservables = 0` (REPONER) o `docksLibres = 0` (RETIRAR); si no, `MEDIA`.
- Se reutiliza la disponibilidad de E1 (`domain/estaciones.ts`) para reservables y docks libres.
- Las tareas se guardan en la tabla `tarea` de US-23 (`cantidad`, `prioridad`).

## Riesgos

- Redondeo: usar enteros en las comparaciones evita errores de coma flotante en los límites exactos (3/12 y 2/20).
