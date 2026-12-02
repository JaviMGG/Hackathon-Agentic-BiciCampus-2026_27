# Estado del trabajo

Fichero de estado de /ciclo. Una fila por épica y una por historia.
Cada fila la modifica solo su dueño (o la pieza indicada en docs/sistema-agentes.md).
Estados de épica: descargada → borrador → publicada → cerrada
Estados de historia: aprobada → spec → spec-aprobada → implementada → verificada → revisada → fusionada (o bloqueada)

## Épicas

| Épica | Estado     | Historias         | Notas |
|-------|------------|-------------------|-------|
| E0    | descargada | —                 |       |
| E1    | publicada  | US-1–US-3         |  |
| E2    | descargada | —                 |       |
| E3    | descargada | —                 |       |
| E4    | descargada | —                 |       |

## Historias

| Historia | Issue | Épica | Estado | Rama | Siguiente paso | Dueño |
|----------|-------|-------|--------|------|----------------|-------|
| US-1 | #9 | E1 | aprobada | us-1-consultar-estaciones-con-su-disponibilidad | /spec US-1 | — |
| US-2 | #10 | E1 | aprobada | us-2-ver-la-ficha-de-una | /spec US-2 | — |
| US-3 | #11 | E1 | aprobada | us-3-buscar-vehiculos-con-filtros-combinables | /spec US-3 | — |

## Bloqueos

<!-- - US-n: motivo · quién decide -->
