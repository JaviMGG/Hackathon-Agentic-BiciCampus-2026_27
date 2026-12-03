## Contexto

Funciones puras en `domain/` con el reloj fuera (ADR-007). `tarifas.ts` ya define `RECARGO_EXCESO_CENT`, `esExcedido` y `calcularTotal`; `cobro.ts` (US-12) compone tarifa y bono y deja el recargo en 0.

## Decisiones

- **`cobrarPrestamo`** calcula `excedido = esExcedido(fin − inicio)` (estrictamente mayor que 4 h) y reutiliza `calcularTotal` para el recargo; devuelve `{ importeCent, recargoCent, totalCent, bonoAplicado, excedido }`.
- **Orden**: primero tarifa, bono y tope diario (US-12); el recargo se suma al final y no entra en `pagadoHoyCent` de los cobros siguientes.
- Sin lectura del reloj: `inicio` y `fin` llegan como parámetros.

## Riesgos

- Que el pagado del día incluya recargos de cobros anteriores: `pagadoEnDia` suma solo `importeCent` (US-12), correcto para E3 R4.
