# Estado del trabajo

Fichero de estado de /ciclo. Una fila por épica y una por historia.
Cada fila la modifica solo su dueño (o la pieza indicada en docs/sistema-agentes.md).
Estados de épica: descargada → publicada → cerrada (borrador ya no es una parada: ADR-010)
Estados de historia: aprobada → spec → spec-aprobada → implementada → verificada → revisada → fusionada (o bloqueada)

## Épicas

| Épica | Estado     | Historias         | Notas |
|-------|------------|-------------------|-------|
| E0    | descargada | —                 |       |
| E1    | cerrada    | US-1–US-3         | Auditor de seguridad pendiente (JaviMGG) |
| E2    | publicada  | US-4–US-8         |  |
| E3    | publicada  | US-12–US-16       | Issues #40–#44 |
| E4    | publicada  | US-17–US-22       | Issues #66–#71 (sin puerta 1, ADR-010) |

## Historias

| Historia | Issue | Épica | Estado | Rama | Siguiente paso | Dueño |
|----------|-------|-------|--------|------|----------------|-------|
| US-1 | #9 | E1 | fusionada | us-1-consultar-estaciones-con-su-disponibilidad | — | — |
| US-2 | #10 | E1 | fusionada | us-2-impl-no-encontrado | — | — |
| US-3 | #11 | E1 | fusionada | us-3-buscar-vehiculos-con-filtros-combinables | — | — |
| US-4 | #18 | E2 | aprobada | us-4-reservar-un-vehiculo | /spec US-4 | — |
| US-5 | #19 | E2 | aprobada | us-5-desbloquear-un-vehiculo-reservado-por | /spec US-5 | — |
| US-6 | #20 | E2 | aprobada | us-6-desbloquear-un-vehiculo-disponible-sin | /spec US-6 | — |
| US-7 | #21 | E2 | aprobada | us-7-devolver-un-vehiculo | /spec US-7 | — |
| US-8 | #22 | E2 | aprobada | us-8-caducar-reservas-y-marcar-prestamos | /spec US-8 | — |
| US-9 | #25 | CR1 | aprobada | us-9-devolver-un-patinete-en-zona | /spec US-9 | — |
| US-10 | #26 | CR1 | aprobada | us-10-crear-zonas-de-devolucion-libre | /spec US-10 | — |
| US-11 | #27 | CR1 | aprobada | us-11-recoger-un-vehiculo-fuera-de | /spec US-11 | — |
| US-12 | #40 | E3 | revisada | us-12-cobrar-el-importe-al-devolver | puerta 3: fusionar PR | — |
| US-13 | #41 | E3 | aprobada | us-13-cobrar-el-recargo-por-exceso | /spec US-13 | — |
| US-14 | #42 | E3 | aprobada | us-14-contratar-un-bono | /spec US-14 | — |
| US-15 | #43 | E3 | aprobada | us-15-consultar-mi-cuenta | /spec US-15 | — |
| US-16 | #44 | E3 | aprobada | us-16-bloquear-al-usuario-tras-dos | /spec US-16 | — |
| US-17 | #66 | E4 | aprobada | us-17-reportar-una-incidencia-sobre-un | /spec US-17 | — |
| US-18 | #67 | E4 | aprobada | us-18-reportar-una-incidencia-grave-sobre | /spec US-18 | — |
| US-19 | #68 | E4 | aprobada | us-19-consultar-la-cola-de-incidencias | /spec US-19 | — |
| US-20 | #69 | E4 | aprobada | us-20-avanzar-el-estado-de-una | /spec US-20 | — |
| US-21 | #70 | E4 | aprobada | us-21-resolver-una-incidencia-y-devolver | /spec US-21 | — |
| US-22 | #71 | E4 | aprobada | us-22-consultar-el-panel-de-flota | /spec US-22 | — |
| US-23 | #75 | CR2 | revisada | us-23-ejecutar-el-proceso-de-rebalanceo | puerta 3: fusionar PR | — |
| US-24 | #76 | CR2 | bloqueada | us-24-generar-tareas-de-reposicion-y | fusionar #83, merge de main, verificar y revisor | — |
| US-25 | #77 | CR2 | bloqueada | us-25-generar-tareas-de-recogida-y | fusionar #83 y #84, merge de main, verificar y revisor | — |
| US-26 | #78 | CR2 | aprobada | us-26-consultar-la-cola-de-tareas | /spec US-26 | — |
| US-27 | #79 | CR2 | aprobada | us-27-tomar-una-tarea | /spec US-27 | — |
| US-28 | #80 | CR2 | aprobada | us-28-completar-una-tarea-de-reposicion | /spec US-28 | — |
| US-29 | #81 | CR2 | aprobada | us-29-completar-una-tarea-de-recogida | /spec US-29 | — |

## Bloqueos

- US-24: `verificar` FALLA solo en `testsIntactos` (el test de US-23 llega con el merge de su rama, aún fuera de `main`). Código sin hallazgos (`docs/qa/us-24.md`). Decide: una persona (fusionar #83 o ajustar `verificar.js`).
- US-25: `verificar` FALLA solo en `testsIntactos` (los tests de US-23 y US-24 llegan con el merge de la rama de US-24, aún fuera de `main`). Código sin hallazgos (`docs/qa/us-25.md`). Decide: una persona (fusionar #83 y #84, o ajustar `verificar.js`).

<!-- - US-n: motivo · quién decide -->
