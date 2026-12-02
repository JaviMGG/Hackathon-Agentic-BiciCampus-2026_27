# Design

## Context

La tarifa de E3 ya está implementada como funciones puras en `apps/api/src/domain/tarifas.ts`: `minutosFacturables`, `calcularImporte` (tarifa, bono y tope) y `calcularTotal` (con recargo). También existe `bonos.ts` con el tipo `TipoBono` (`'BASICO' | 'PLUS'`). Lo que falta es componer esas reglas al cerrar un préstamo: decidir el bono vigente en el instante de inicio, sumar lo pagado el día de la devolución y devolver el cobro completo. La devolución de E2 (US-7) no existe todavía en `apps/api/src/http/`.

Ver `proposal.md` para la motivación.

## Goals / Non-Goals

**Goals:**
- Una función pura que, dados los datos de un préstamo cerrado, devuelve `importeCent`, `recargoCent`, `totalCent` y `bonoAplicado`.
- Una función pura que suma lo pagado en tarifas en el día natural (Europe/Madrid) de la devolución.
- Reutilizar `tarifas.ts` sin cambiar su comportamiento.

**Non-Goals:**
- Persistir el préstamo ni exponer endpoints: eso pertenece a la devolución de US-7.
- Recargo por exceso como historia propia (US-13): aquí solo se compone con `calcularTotal`, que ya lo calcula.
- Búsqueda de bonos y su validación (US-14).

## Decisions

- **Módulo nuevo `apps/api/src/domain/cobro.ts`** con dos funciones puras. Alternativa descartada: añadir parámetros a `calcularImporte`, que mezclaría la tarifa con la lógica de préstamo y de calendario.
- **El bono se resuelve fuera, a partir de `inicio`.** La función recibe el `TipoBono | null` ya vigente en el inicio, así la regla E3 R2 se prueba con fechas sin reloj interno. La resolución por fecha va en el caso de uso de US-7.
- **El día se calcula con `now: Date` inyectado** (ADR-007) y zona `Europe/Madrid`. `pagadoEnDia` recibe la fecha de devolución como parámetro y no lee el reloj.
- **Nombres de bono**: la implementación usa `PLUS`/`BASICO` (tipo `TipoBono`). Los criterios de los ejemplos dicen `BONO_PLUS`/`BONO_BASICO`; se traducen al tipo en los tests. Esto no cambia el comportamiento y queda pendiente de confirmar con el coach en E3.

## Risks / Trade-offs

- [Duplicar reglas de `tarifas.ts`] → No se duplican: `cobro.ts` solo compone. Los tests de `tarifas.test.ts` siguen válidos.
- [Zona horaria del día natural] → `pagadoEnDia` convierte con `Europe/Madrid` y los tests fijan fechas de 30-nov/1-dic (CA12) para cubrir el cambio de día.
- [US-7 aún sin implementar] → Los tests de esta historia son de dominio; la integración con la devolución queda para la historia de US-7, que cita este módulo.

## Migration Plan

No aplica: son funciones nuevas sin datos existentes que migrar.

## Open Questions

- Ninguna que cambie specs o tareas. La modificación de US-7 se decide al implementar esa historia.
