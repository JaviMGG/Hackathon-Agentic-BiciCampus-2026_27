## Why

Historia **[US-26] Consultar la cola de tareas** (issue #78, épica CR2): el OPERARIO ve las tareas ordenadas por prioridad y antigüedad para atender primero lo más urgente.

## What Changes

- Nuevo endpoint `GET /api/tareas?usuarioId=u4` que devuelve las tareas abiertas ordenadas por prioridad (`ALTA`, `MEDIA`, `BAJA`) y, a igual prioridad, por `creadaEn` ascendente (CR2.W6).
- Reglas cubiertas: CR2.W6 (ordenación).

## Capabilities

### New Capabilities
- `cola-de-tareas`: consulta ordenada de las tareas del operario.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Creación de tareas (US-23 a US-25), tomar y completar (US-27 a US-29), KPI del panel (US-22).

## Preguntas abiertas

- La épica no dice si la cola incluye las `ASIGNADA`: se devuelven las abiertas (`PENDIENTE` y `ASIGNADA`, wireframe y W11); ningún criterio lo ejercita. Las `HECHA` y `CANCELADA` no se listan.
- La épica no asigna código de error a un usuario que no sea OPERARIO al consultar; no se especifica.
- Identificación del usuario: `usuarioId` en la query (convención de US-10 y US-11; sin login, E0).
- Dependencia: tabla `tarea` de US-23.
