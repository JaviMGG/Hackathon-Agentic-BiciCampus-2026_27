# Proposal

Historia: [US-12] Cobrar el importe al devolver un vehículo · issue #40 · épica E3 (`docs/epicas/E3.md`).

## Why

Hoy la devolución no calcula ningún importe: la historia de E2 cierra el préstamo, pero no dice cuánto se cobra. E3 define la tarifa (bici, patinete, bonos y tope diario), y sin esta historia el sistema no cobra nada. Es el paso de E3 que hace falta antes de que el panel de E4 pueda sumar ingresos.

## What Changes

- Al devolver un vehículo, el préstamo se queda con `importeCent` calculado según la tarifa de E3:
  - Bici: 30 min gratis y 0,50 € por cada bloque de 15 min o fracción.
  - Patinete: 0,50 € de desbloqueo más 0,15 € por minuto.
  - Minutos facturables redondeados hacia arriba (E2).
- El bono vigente **al inicio** del préstamo (no al de la devolución) modifica la tarifa: `BONO_BASICO` da 60 min gratis en bici; `BONO_PLUS` da 60 min gratis en bici y 50 % de descuento en patinete, con redondeo al céntimo `.5` hacia arriba. Un bono vigente cubre desde `desde` hasta `hasta`, ambos incluidos.
- Tope diario: el usuario no paga más de 6,00 € por día natural. El importe se limita a lo que falte hasta el tope y el día es el de la devolución.
- No se implementa el recargo por exceso (US-13) ni la contratación de bonos (US-14).

**No es un cambio que rompa contratos ya aprobados en su forma**, pero **sí cambia el comportamiento de la devolución de US-7**: hoy cierra el préstamo sin importe. Esa modificación de US-7 queda **pendiente de decisión** (ver «Preguntas abiertas»).

## Capabilities

### New Capabilities
- `importe-viaje`: cálculo del importe de un préstamo al devolverlo, con tarifa por tipo de vehículo, bono vigente al inicio y tope diario. Cubre E3 R1, R2 y R3.

### Modified Capabilities
- Ninguna. No existen specs base en `openspec/specs/` (`openspec list --specs` no devuelve nada), así que un delta `MODIFIED` de US-7 no sería válido al archivar. La modificación de la devolución se decidirá cuando exista la spec de US-7.

## Preguntas abiertas

- **US-7 (devolución)**: el issue dice «Modifica: US-7». Hay que decidir si el importe se especifica como nueva capacidad (esta propuesta) y la devolución de US-7 solo lo invoca, o si US-7 se reabre con un delta `MODIFIED` cuando su spec base exista.
- **Códigos HTTP** de ADR-004 (sin confirmar por el coach): esta historia no introduce errores de negocio nuevos; los del bono (`FECHA_NO_PERMITIDA`, `BONO_YA_ACTIVO`) pertenecen a US-14.
- **Tipo de bono**: el cuerpo de US-14 usa `BONO_PLUS` y el diccionario de E3 dice `BASICO`/`PLUS`. Los criterios de esta historia usan los nombres de los ejemplos de E3 (`BONO_PLUS`, `BONO_BASICO`) y hay que confirmarlo.

## Impact

- Dominio: `apps/api/src/domain/` (ya existe `tarifas.ts` con `calcularImporte` y `TOPE_DIARIO_CENT`; la historia debe cubrir la tarifa completa con bono y tope por día).
- Aplicación y HTTP: la devolución de E2 debe llamar al cálculo del importe. Esa integración depende de US-7.
- Persistencia: el préstamo guarda `importeCent`, `recargoCent`, `totalCent` y `bonoAplicado` (ver diccionario de E3).
- Fuera de alcance: recargo por exceso (US-13), contratación de bonos (US-14), consulta de cuenta (US-15) y bloqueo por excesos (US-16).
