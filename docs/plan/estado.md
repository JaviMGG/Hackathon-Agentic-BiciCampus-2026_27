# Estado del trabajo

Fichero de estado de /ciclo. Una fila por épica y una por historia.
Cada fila la modifica solo su dueño (o la pieza indicada en docs/sistema-agentes.md).
Estados de épica: descargada → publicada → cerrada (borrador ya no es una parada: ADR-010)
Estados de historia: aprobada → spec → spec-aprobada → implementada → verificada → revisada → fusionada (o bloqueada)

## Épicas

| Épica | Estado     | Historias         | Notas |
|-------|------------|-------------------|-------|
| E0    | descargada | —                 |       |
| E1    | cerrada    | US-1–US-3         | Auditoría de seguridad hecha (docs/qa/seguridad-E1.md) |
| E2    | cerrada    | US-4–US-8         | Auditoría de seguridad APROBADA, incluye CR1 (docs/qa/seguridad-E2.md) |
| E3    | cerrada    | US-12–US-16       | Issues #40–#44 · auditoría de seguridad APROBADA (docs/qa/seguridad-E3.md) |
| E4    | cerrada    | US-17–US-22       | Issues #66–#71 · auditoría de seguridad APROBADA, incluye CR2 (docs/qa/seguridad-E4.md) |

## Historias

| Historia | Issue | Épica | Estado | Rama | Siguiente paso | Dueño |
|----------|-------|-------|--------|------|----------------|-------|
| US-1 | #9 | E1 | fusionada | us-1-consultar-estaciones-con-su-disponibilidad | — | — |
| US-2 | #10 | E1 | fusionada | us-2-impl-no-encontrado | — | — |
| US-3 | #11 | E1 | fusionada | us-3-buscar-vehiculos-con-filtros-combinables | — | — |
| US-4 | #18 | E2 | fusionada | us-4-reservar-un-vehiculo | — | 2026-12-03 |
| US-5 | #19 | E2 | fusionada | us-5-desbloquear-un-vehiculo-reservado-por | — | 2026-12-03 |
| US-6 | #20 | E2 | fusionada | us-6-desbloquear-un-vehiculo-disponible-sin | — | — |
| US-7 | #21 | E2 | fusionada | us-7-devolver-un-vehiculo | — | 2026-12-03 |
| US-8 | #22 | E2 | fusionada | us-8-caducar-reservas-y-marcar-prestamos | — | 2026-12-03 |
| US-9 | #25 | CR1 | fusionada | us-9-devolver-un-patinete-en-zona | — | 2026-12-03 |
| US-10 | #26 | CR1 | fusionada | us-10-crear-zonas-de-devolucion-libre | — | 2026-12-03 |
| US-11 | #27 | CR1 | fusionada | us-11-recoger-un-vehiculo-fuera-de | — | 2026-12-03 |
| US-12 | #40 | E3 | fusionada | cr-1-cambio-requisitos | — | — |
| US-13 | #41 | E3 | fusionada | us-13-cobrar-el-recargo-por-exceso | — | — |
| US-14 | #42 | E3 | fusionada | us-14-contratar-un-bono | — | 2026-12-03 |
| US-15 | #43 | E3 | fusionada | us-15-consultar-mi-cuenta | — | 2026-12-03 |
| US-16 | #44 | E3 | fusionada | us-16-bloquear-al-usuario-tras-dos | — | 2026-12-03 |
| US-17 | #66 | E4 | fusionada | us-17-reportar-una-incidencia-sobre-un | — | 2026-12-03 |
| US-18 | #67 | E4 | fusionada | us-18-reportar-una-incidencia-grave-sobre | — | 2026-12-03 |
| US-19 | #68 | E4 | fusionada | us-19-consultar-la-cola-de-incidencias | — | 2026-12-03 |
| US-20 | #69 | E4 | fusionada | us-20-avanzar-el-estado-de-una | — | 2026-12-03 |
| US-21 | #70 | E4 | fusionada | us-21-resolver-una-incidencia-y-devolver | — | 2026-12-03 |
| US-22 | #71 | E4 | fusionada | us-22-consultar-el-panel-de-flota | — | 2026-12-03 |
| US-23 | #75 | CR2 | fusionada | us-23-ejecutar-el-proceso-de-rebalanceo | — | — |
| US-24 | #76 | CR2 | fusionada | us-24-generar-tareas-de-reposicion-y | — | 2026-12-03 |
| US-25 | #77 | CR2 | fusionada | us-25-generar-tareas-de-recogida-y | — | 2026-12-03 |
| US-26 | #78 | CR2 | fusionada | us-26-consultar-la-cola-de-tareas | — | — |
| US-27 | #79 | CR2 | fusionada | us-27-tomar-una-tarea | — | — |
| US-28 | #80 | CR2 | fusionada | us-28-completar-una-tarea-de-reposicion | — | — |
| US-29 | #81 | CR2 | fusionada | us-29-completar-una-tarea-de-recogida | — | — |

## Bloqueos


<!-- - US-n: motivo · quién decide -->
- US-11: el revisor rechaza (2 vueltas) porque recoger un vehículo que no está FUERA_DE_ESTACION no tiene criterio: el código ya responde 409 VEHICULO_NO_DISPONIBLE, falta añadir el escenario y su test a la spec y aprobarlo en la puerta 2 · equipo (coach para el código)
