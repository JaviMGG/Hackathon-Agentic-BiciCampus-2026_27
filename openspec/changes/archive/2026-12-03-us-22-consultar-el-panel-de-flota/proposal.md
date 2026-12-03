## Why

Historia **[US-22] Consultar el panel de flota** (issue #71, épica E4, modificada por **CR2** W11): el GESTOR ve de un vistazo la disponibilidad, los viajes, los ingresos, las incidencias abiertas y las estaciones más usadas, y ahora también las tareas abiertas y el tiempo medio de resolución del rebalanceo.

## What Changes

- Nuevo endpoint `GET /api/panel?usuarioId=…`, solo para el GESTOR (`ROL_NO_AUTORIZADO`, 409).
- KPI de E4: disponibilidad, viajes de hoy, ingresos de hoy (céntimos), incidencias abiertas con desglose y top 3 de estaciones.
- KPI añadidos por CR2.W11: «Tareas abiertas» y «Tiempo medio de resolución» (minutos, últimos 7 días).
- Reglas cubiertas: E4.Panel (sin número) y CR2.W11. Los criterios CA9–CA11 son los que añade CR2, con la numeración de docs/historias/CR2.md, que es la que lee verificar (CA7 y CA8 no existen: CR2 numera a continuación de los CA1–CA8 que preveía E4).

## Capabilities

### New Capabilities
- `panel-de-flota`: indicadores de la flota y del rebalanceo para el GESTOR.

### Modified Capabilities
(ninguna: no existe aún una spec de panel en `openspec/specs/`; los KPI de CR2 se entregan junto con los de E4)

## Fuera de alcance

Reportar y atender incidencias (US-17 a US-21), préstamos (E2), generación y gestión de tareas (US-23 a US-29), la pantalla del panel.

## Preguntas abiertas

- Recuento de la semilla: 80 vehículos y solo B-060 AVERIADO ⇒ 79 de 79 y 78 de 79 (ejemplos de E4); el borrador de la PR #47 decía 78 de 78 y 77 de 78. Corregido en el issue.
- La épica no dice cómo se redondea la media del tiempo de resolución: se redondea hacia arriba (regla general de minutos), pendiente de confirmar.
- Sin tareas HECHA en 7 días el tiempo medio no está definido: se devuelve `null`; ningún criterio lo ejercita.
- Forma de la respuesta (importes en céntimos, la interfaz da formato): `{ disponibilidadPct, disponibles, flotaOperativa, viajesHoy, ingresosHoyCent, incidenciasAbiertas: { total, grave, leve }, topEstaciones: [{ estacionId, salidas }], tareasAbiertas, tiempoMedioResolucionMin }`.
- Dependencias: tablas `prestamo` (E2/E3), `incidencia` (E4) y `tarea` (US-23), con columnas en snake_case según los diccionarios de datos, y reloj `createApp({ db, ahora })`.
