# Cambios de requisitos

Fuentes: `docs/epicas/CR1.md`, `docs/epicas/CR2.md`, `docs/historias/CR1.md`, `docs/historias/CR2.md`, `docs/plan/cambios-log.md` y las PRs indicadas. Todo a 2026-12-02.

## CR1 · Zonas y devolución libre

| Dato | Valor |
|---|---|
| Publicado | día 2, 17:45 (fila de `cambios-log.md`) |
| Entró en el sistema | 20:36 (fila de `cambios-log.md`, rama `cr-1-cambio-requisitos`, PR #65) |
| Informe de impacto | `docs/plan/impacto-CR1.md` (en la rama de #65, generado con `npm run impacto -- CR1`) |
| Change de OpenSpec | `cr-1-zonas-devolucion-libre` |
| Historias existentes reabiertas | US-12 (recargo de 1,00 €: CA14–CA17 en rojo en `apps/api/src/domain/cobro.test.ts`) y US-7 (devolver en zona libre, por su propia rama, PR #59) |
| Historias nuevas | US-9, US-10 y US-11 (issues #25, #26 y #27), con specs en las PRs #64, #62 y #63 |

- **Cómo entró:** el analista (sonnet) generó `docs/historias/CR1.md` (LEC-004); `/spec US-9`, `/spec US-10` y `/spec US-11` refinaron los criterios y dejaron los tests en rojo; `/cambio CR1` aplicó el CR sobre las historias ya existentes.
- **El informe de impacto sobrestimaba:** listaba US-18, US-4, US-5, US-6, US-11, US-28, US-14 y US-15 por compartir códigos de error (`VEHICULO_NO_DISPONIBLE`, `ESTACION_LLENA`, `NO_ES_TITULAR`…) con CR1. El alcance real se acotó a mano a US-12 y US-7.
- **Pendiente:** el HTTP de `DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA` y `DEVOLUCION_LIBRE_BLOQUEADA` («pendiente ADR-004»). Los tests de US-9 usan una propuesta (409, 409 y 422) a confirmar con un coach.
- **Estado:** ninguna de las PRs #58–#65 está fusionada. En `docs/plan/estado.md` de `main` las historias de CR1 siguen en `aprobada`.
- **Coste:** sin medir por separado. Ver `coste.md` (LEC-004 solo mide el analista).

## CR2 · Rebalanceo y tareas del operario (en curso, Marcos)

| Dato | Valor |
|---|---|
| Publicado | día 2, 18:15 (`docs/epicas/CR2.md`) |
| Historias | 8, en `docs/historias/CR2.md` (PR #49 de Marcos, fusionado) |
| Analista | sonnet: 39.303 tokens, 110 s, 49 criterios (LEC-004) |
| Informe de impacto | `docs/plan/impacto-CR2.md`, generado en local y **sin commit** |
| Change de OpenSpec y `/cambio CR2` | no existen todavía; `cambios-log.md` de `main` no tiene filas |

- Según el informe de impacto local, CR2 cruza E1, E2, E4 y CR1 y cita los códigos `VEHICULO_NO_DISPONIBLE` (E2.R2), `ESTACION_LLENA` (E2.R9) y `ROL_NO_AUTORIZADO` (E4.R8). Los códigos nuevos son `FUERA_DE_ESTACION`, `CUPO_OPERARIO` y `VEHICULOS_INSUFICIENTES`.
- **Lección ya aplicada (LEC-004):** el analista repitió con CR2 los dos defectos de formato que había tenido con CR1 (`Modifica: US-n` mal colocado y `CA` reiniciados en CA1). Se corrigió `analista.md`, `publicar.mjs` acepta ambas posiciones y `publicar.test.mjs` lo fija.
- **Pendiente de Marcos:** publicar las historias de CR2 y entregar el CR para `/cambio`.
