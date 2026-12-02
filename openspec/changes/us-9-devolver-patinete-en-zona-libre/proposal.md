## Why

Historia **[US-9] Devolver un patinete en zona libre** (issue #25, cambio de requisitos CR1, reglas C2–C6): el USUARIO devuelve un patinete en una zona libre autorizada, sin depender de una estación con dock libre, a cambio de un recargo y con un límite de uso.

## What Changes

- `POST /api/prestamos/:id/devolver` (US-7) admite `{ usuarioId, zonaId }` en lugar de `{ estacionId }`: es una **devolución libre**. Se rechaza un cuerpo con ambos (422 `PETICION_INVALIDA`).
- Orden de validación de CR1: `NO_ES_TITULAR` → `DEVOLUCION_LIBRE_NO_PERMITIDA` (solo patinetes) → zona inexistente (404 `NO_ENCONTRADO`) → `ZONA_PROHIBIDA` → `DEVOLUCION_LIBRE_BLOQUEADA` (máximo 3 en 7 días).
- Éxito (C4): el préstamo pasa a `FINALIZADO` con `zonaDestinoId`; el patinete queda `FUERA_DE_ESTACION` en esa zona, sin estación ni dock, con la batería rebajada como en E2 R11.
- Cobro (C5): se integra `cobrarPrestamo` de US-12 con `devolucionLibre: true`: recargo de 1,00 € que no se descuenta con el bono ni cuenta para el tope diario. La respuesta lleva `importeCent`, `recargoCent` y `totalCent`.
- Un rechazo no cambia nada: el préstamo sigue `EN_CURSO` y el vehículo `EN_USO`.

## Capabilities

### New Capabilities
- `devolucion-libre`: devolución de patinetes en zonas libres con recargo y límite.

### Modified Capabilities
(ninguna: `devolucion-vehiculos` de US-7 aún no está en `openspec/specs/`)

## Fuera de alcance

Devolver en estación (US-7), el importe y el bono sin devolución libre (US-12), el recargo por exceso (US-13), crear zonas (US-10) y recoger el vehículo (US-11).

## Dependencias

Comparte endpoint y esquema con US-7 (`prestamo`, `usuario`, `sembrarE2`, `createApp({ db, ahora })`) y compone `cobrarPrestamo` de US-12 reabierto por CR1 (CA14–CA17, `cr-1-zonas-devolucion-libre`). Las zonas vienen de `sembrarE1`. Al implementar hay que extender la devolución de US-7, no duplicarla. Hacen falta además:
- columnas en `prestamo`: `zona_destino_id`, `importe_cent`, `recargo_cent`, `bono_aplicado` (campos de E3 sobre `Prestamo`);
- una tabla `bono(usuario_id, tipo, desde, hasta)` con los bonos de E0 (u2 `PLUS`), que US-14 definirá.

## Preguntas abiertas

- **HTTP de los códigos nuevos**: `DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA` y `DEVOLUCION_LIBRE_BLOQUEADA` no están en la tabla de ADR-004 y la historia original decía «HTTP pendiente». Los tests necesitan un número, así que se propone: `ZONA_PROHIBIDA` 409 (estado de la zona), `DEVOLUCION_LIBRE_BLOQUEADA` 409 (límite del usuario) y `DEVOLUCION_LIBRE_NO_PERMITIDA` 422 (petición inválida para ese vehículo, como `TIPO_NO_APLICABLE`). Pendiente de que un coach lo confirme y de añadirlo a ADR-004.
- «Últimos 7 días»: se cuenta hacia atrás desde `now`. Qué pasa con una devolución de hace exactamente 7 días queda sin definir; CA10 solo fija que una de hace 8 días no cuenta.
- Una zona inexistente no tiene código en CR1: se usa el 404 genérico de ADR-009.
- E3 documenta `recargoCent` como «0 o 500»; con CR1 puede ser 100 (libre) o 500 (exceso). La suma de ambos queda para US-13.
