## Why

Historia **[US-17] Reportar una incidencia sobre un vehículo** (issue #66, épica E4): el USUARIO avisa de un problema para que el operario lo repare. Es la base de las incidencias que usan US-18 a US-21 y el panel (US-22).

## What Changes

- Nuevo endpoint `POST /api/vehiculos/:id/incidencias` con `{ usuarioId, tipo, descripcion }`; 201 con `{ incidencia }`.
- Reglas E4 R1 (descripción de 5 a 200), R2 (`BATERIA` solo en patinetes), R3 (sin duplicadas), R4 (5 por usuario y día) y R6 (LEVE no cambia el vehículo).
- Gravedad derivada del tipo (`FRENOS`, `PINCHAZO` → `GRAVE`; el resto `LEVE`).
- Nueva tabla `incidencia(id, vehiculo_id, usuario_id, tipo, gravedad, descripcion, estado, creada_en, resuelta_en)`.
- Errores: 422 `DESCRIPCION_INVALIDA`, 422 `TIPO_NO_APLICABLE`, 409 `INCIDENCIA_DUPLICADA`, 409 `LIMITE_INCIDENCIAS` (ADR-004); si fallan varios, el primero de la tabla.

## Capabilities

### New Capabilities
- `reportar-incidencia`: alta de incidencias con sus validaciones.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Efecto de las incidencias GRAVE en el vehículo y en el cobro (US-18), cola y ciclo de vida (US-19 a US-21) y panel (US-22).

## Preguntas abiertas

- ADR-004 pone `DESCRIPCION_INVALIDA`/`TIPO_NO_APLICABLE` en 422 y `INCIDENCIA_DUPLICADA`/`LIMITE_INCIDENCIAS` en 409 (esta última, alternativa de la tabla): se sigue la tabla.
- Tipo desconocido o cuerpo mal formado: 422 `PETICION_INVALIDA` (ADR-009); ningún criterio lo ejercita. Vehículo inexistente: 404 `NO_ENCONTRADO` (ADR-009).
- Los criterios de gravedad GRAVE (efecto en el vehículo) son de US-18; aquí solo se comprueba que la gravedad se deriva del tipo (CA3 y CA7 con LEVE).
- Dependencias: `sembrarE2` (tabla `usuario`) y `createApp({ db, ahora })` de US-6.
