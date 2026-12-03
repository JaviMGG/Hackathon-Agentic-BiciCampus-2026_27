# Tasks

## 1. Tests en rojo (un test por criterio, en `apps/api/src/domain/cobro.test.ts`)

- [x] 1.1 [US-12] CA1 Bici de 30 minutos no paga (E3 R1)
- [x] 1.2 [US-12] CA2 Bici de 30 min 01 s cobra el primer bloque (E3 R1)
- [x] 1.3 [US-12] CA3 Bici de 31 minutos cobra 0,50 € (E3 R1)
- [x] 1.4 [US-12] CA4 Bici de 46 minutos cobra dos bloques (E3 R1)
- [x] 1.5 [US-12] CA5 Patinete de 10 minutos cobra desbloqueo y minutos (E3 R1)
- [x] 1.6 [US-12] CA6 BONO_PLUS vigente al inicio da 60 minutos gratis en bici (E3 R2)
- [x] 1.7 [US-12] CA7 BONO_PLUS descuenta el 50 % en patinete (E3 R2)
- [x] 1.8 [US-12] CA8 Bono caducado no se aplica (E3 R2)
- [x] 1.9 [US-12] CA9 El bono vigente al inicio se aplica aunque caduque antes de la devolución (E3 R2)
- [x] 1.10 [US-12] CA10 El importe se limita a lo que falta para 6,00 € (E3 R3)
- [x] 1.11 [US-12] CA11 Con el tope diario ya alcanzado el viaje cobra 0 € (E3 R3)
- [x] 1.12 [US-12] CA12 El tope se cuenta por el día de la devolución (E3 R3)
- [x] 1.13 [US-12] CA13 Los pagos del mismo día de la devolución sí cuentan (E3 R3, derivado, sin ejemplo en la épica)

## 2. Implementación en el dominio

- [x] 2.1 [US-12] `cobrarPrestamo` en `apps/api/src/domain/cobro.ts`: compone `calcularTotal` de `tarifas.ts` y devuelve `importeCent`, `recargoCent`, `totalCent` y `bonoAplicado`
- [x] 2.2 [US-12] `pagadoEnDia` en `cobro.ts`: suma los cobros cuyo fin cae en el día natural de la devolución (Europe/Madrid), con la fecha como parámetro
- [x] 2.3 [US-12] Hacer pasar los tests 1.1 a 1.13 sin modificar los tests

## 3. Verificación

- [x] 3.1 [US-12] `npm test` en verde, incluidos los tests existentes de `tarifas.test.ts` y `bonos.test.ts`
- [x] 3.2 [US-12] Revisión de que `cobro.ts` no lee el reloj ni usa `Date.now()` (ADR-007)

## Workflow follow-up

- Archivar el change tras fusionar la historia (`openspec-archive-change`).
- Decidir con el coach los códigos HTTP y el nombre del tipo de bono de E3 (ver `proposal.md`, «Preguntas abiertas»).
- Decidir cuándo se reabre US-7 y se añade el delta `MODIFIED` de la devolución.
