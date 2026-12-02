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
| E2    | publicada  | US-4–US-8         |  |
| E3    | publicada  | US-12–US-16       | Issues #40–#44 |
| E4    | borrador   | US-17–US-22       | Puerta 1 pendiente (ESTADO: PENDIENTE) |

## Historias

| Historia | Issue | Épica | Estado | Rama | Siguiente paso | Dueño |
|----------|-------|-------|--------|------|----------------|-------|
| US-1 | #9 | E1 | fusionada | us-1-consultar-estaciones-con-su-disponibilidad | — | — |
| US-2 | #10 | E1 | fusionada | us-2-ver-la-ficha-de-una | — | — |
| US-3 | #11 | E1 | spec | us-3-buscar-vehiculos-con-filtros-combinables | puerta 2: revisar spec (reabierta por ADR-009) | — |
| US-4 | #18 | E2 | aprobada | us-4-reservar-un-vehiculo | /spec US-4 | — |
| US-5 | #19 | E2 | aprobada | us-5-desbloquear-un-vehiculo-reservado-por | /spec US-5 | — |
| US-6 | #20 | E2 | aprobada | us-6-desbloquear-un-vehiculo-disponible-sin | /spec US-6 | — |
| US-7 | #21 | E2 | aprobada | us-7-devolver-un-vehiculo | /spec US-7 | — |
| US-8 | #22 | E2 | aprobada | us-8-caducar-reservas-y-marcar-prestamos | /spec US-8 | — |
| US-9 | #25 | CR1 | aprobada | us-9-devolver-un-patinete-en-zona | /spec US-9 | — |
| US-10 | #26 | CR1 | aprobada | us-10-crear-zonas-de-devolucion-libre | /spec US-10 | — |
| US-11 | #27 | CR1 | aprobada | us-11-recoger-un-vehiculo-fuera-de | /spec US-11 | — |
| US-12 | #40 | E3 | aprobada | us-12-cobrar-el-importe-al-devolver | /spec US-12 | — |
| US-13 | #41 | E3 | aprobada | us-13-cobrar-el-recargo-por-exceso | /spec US-13 | — |
| US-14 | #42 | E3 | aprobada | us-14-contratar-un-bono | /spec US-14 | — |
| US-15 | #43 | E3 | aprobada | us-15-consultar-mi-cuenta | /spec US-15 | — |
| US-16 | #44 | E3 | aprobada | us-16-bloquear-al-usuario-tras-dos | /spec US-16 | — |

## Bloqueos

<!-- - US-n: motivo · quién decide -->
- US-3: el revisor rechaza (docs/qa/us-3.md): el 422 por parámetros inválidos va sin `code` y ADR-004 exige `{ code, message }`. Ninguna épica define el código y no se inventa. Hace falta decidir el `code` (y su fila en ADR-004), añadir un test a la spec y volver a aprobar la puerta 2 · quién decide: Marcos o Brad.
