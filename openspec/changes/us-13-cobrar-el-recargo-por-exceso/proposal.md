## Why

Historia **[US-13] Cobrar el recargo por exceso** (issue #41, épica E3, modifica US-7): el USUARIO ve un recargo al devolver un préstamo de más de 4 h y entiende por qué paga más.

## What Changes

- `cobrarPrestamo` (US-12) calcula `excedido` (duración > 4 h, E2 R12) y suma `recargoCent = 500` después del tope diario (E3 R4); el recargo no cuenta para el tope.
- El resultado incluye `excedido`; `totalCent` = `importeCent` + `recargoCent`.
- Reglas cubiertas: E3 R4.

## Capabilities

### New Capabilities
- `recargo-por-exceso`: recargo y marca de exceso al cobrar un préstamo.

### Modified Capabilities
(ninguna: la spec de US-12 (`importe-viaje`) aún no está archivada; este change la amplía sin tocarla)

## Fuera de alcance

La devolución HTTP (US-7, `POST /api/prestamos/:id/devolver`), el marcado de excedido en curso por mantenimiento (US-8) y la penalización por dos excesos (US-16).

## Preguntas abiertas

- US-12 deja `recargoCent: 0` en `cobrarPrestamo`; aquí se amplía. La función `calcularTotal` de `domain/tarifas.ts` ya calcula el recargo y puede reutilizarse.
- Si el préstamo ya está `excedido` por el mantenimiento (US-8) pero la duración es ≤ 4 h no puede ocurrir; no se especifica.
- Los criterios se prueban en el dominio, como US-12; la integración con la devolución HTTP queda para US-7.
