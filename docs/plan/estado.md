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
| US-4 | #18 | E2 | revisada | us-4-reservar-un-vehiculo | puerta 3: fusionar PR #104 (otra persona, --merge) | 2026-12-03 |
| US-5 | #19 | E2 | revisada | us-5-desbloquear-un-vehiculo-reservado-por | puerta 3: fusionar PR #61 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-6 | #20 | E2 | revisada | us-6-desbloquear-un-vehiculo-disponible-sin | puerta 3: fusionar PR (otra persona) | — |
| US-7 | #21 | E2 | revisada | us-7-devolver-un-vehiculo | puerta 3: fusionar PR #59 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-8 | #22 | E2 | revisada | us-8-caducar-reservas-y-marcar-prestamos | puerta 3: fusionar PR #60 (otra persona, --merge) | 2026-12-03 |
| US-9 | #25 | CR1 | revisada | us-9-devolver-un-patinete-en-zona | puerta 3: fusionar PR #64 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-10 | #26 | CR1 | revisada | us-10-crear-zonas-de-devolucion-libre | puerta 3: fusionar PR #62 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-11 | #27 | CR1 | revisada | us-11-recoger-un-vehiculo-fuera-de | puerta 3: fusionar PR #63 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-12 | #40 | E3 | revisada | cr-1-cambio-requisitos | puerta 3: fusionar PR #65 | — |
| US-13 | #41 | E3 | revisada | us-13-cobrar-el-recargo-por-exceso | puerta 3: fusionar PR #91 | — |
| US-14 | #42 | E3 | revisada | us-14-contratar-un-bono | puerta 3: fusionar PR #92 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-15 | #43 | E3 | revisada | us-15-consultar-mi-cuenta | puerta 3: fusionar PR #93 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-16 | #44 | E3 | revisada | us-16-bloquear-al-usuario-tras-dos | puerta 3: fusionar PR #94 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-17 | #66 | E4 | revisada | us-17-reportar-una-incidencia-sobre-un | puerta 3: fusionar PR #95 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-18 | #67 | E4 | bloqueada | us-18-reportar-una-incidencia-grave-sobre | CA7 espera POST /reservar (US-4); fusionar antes US-7 (docs/qa/us-18.md) | — |
| US-19 | #68 | E4 | revisada | us-19-consultar-la-cola-de-incidencias | puerta 3: fusionar PR #97 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-20 | #69 | E4 | revisada | us-20-avanzar-el-estado-de-una | puerta 3: fusionar PR #98 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-21 | #70 | E4 | revisada | us-21-resolver-una-incidencia-y-devolver | puerta 3: fusionar PR #99 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-22 | #71 | E4 | revisada | us-22-consultar-el-panel-de-flota | puerta 3: fusionar PR #90 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-23 | #75 | CR2 | revisada | us-23-ejecutar-el-proceso-de-rebalanceo | puerta 3: fusionar PR | — |
| US-24 | #76 | CR2 | revisada | us-24-generar-tareas-de-reposicion-y | puerta 3: fusionar PR #84 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-25 | #77 | CR2 | revisada | us-25-generar-tareas-de-recogida-y | puerta 3: fusionar PR #85 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-26 | #78 | CR2 | revisada | us-26-consultar-la-cola-de-tareas | puerta 3: fusionar PR #86 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-27 | #79 | CR2 | revisada | us-27-tomar-una-tarea | puerta 3: fusionar PR #87 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-28 | #80 | CR2 | revisada | us-28-completar-una-tarea-de-reposicion | puerta 3: fusionar PR #88 (otra persona, --merge, en orden del tren) | 2026-12-03 |
| US-29 | #81 | CR2 | revisada | us-29-completar-una-tarea-de-recogida | puerta 3: fusionar PR #89 (otra persona, --merge, en orden del tren) | 2026-12-03 |

## Bloqueos


<!-- - US-n: motivo · quién decide -->
- US-11: el revisor rechaza (2 vueltas) porque recoger un vehículo que no está FUERA_DE_ESTACION no tiene criterio: el código ya responde 409 VEHICULO_NO_DISPONIBLE, falta añadir el escenario y su test a la spec y aprobarlo en la puerta 2 · equipo (coach para el código)
