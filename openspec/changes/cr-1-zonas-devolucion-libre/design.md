## Contexto

`domain/cobro.ts` (US-12, ya en `main`) compone la tarifa y el bono y devuelve `recargoCent: 0` fijo; el recargo por exceso es de US-13. CR1 C5 añade otro recargo, el de la devolución libre. Capas y reloj como en US-12 (ADR-007): funciones puras, sin leer la hora.

## Decisiones

- **Entrada nueva**: `CobroPrestamoEntrada` gana `devolucionLibre?: boolean` (por defecto `false`). `cobrarPrestamo` pone `recargoCent = 100` si es `true`, y `totalCent = importeCent + recargoCent`.
- **Fuera de tarifa**: el recargo se suma después de `calcularImporte`, así que el bono y el tope diario no lo tocan. `pagadoEnDia` sigue sumando solo `importeCent`.
- **Con US-13**: cuando exista el recargo por exceso, `recargoCent` será la suma de ambos (libre 100 + exceso 500). Esta historia solo añade el término de devolución libre.
- **Validación de que solo los patinetes devuelven en zona** (C2) y los límites (C6) no son de esta función: son de US-9.

## Riesgos

- US-13 puede cambiar la forma de `recargoCent`; se resuelve en su propio `/spec`.
- Editar `cobro.test.ts` tras la aprobación de US-12 hace saltar `testsIntactos`: es lo esperado y la historia vuelve a pasar por `/spec` y `/aprobar`.
