# Trazabilidad

Evidencia del criterio B (SDD real). Estado de `main` a 2026-12-03, tras fusionar las 29 historias.

Fuentes: `docs/plan/estado.md`, `gh pr list --state all`, `openspec/changes/archive/`, `docs/qa/us-n.json` (salida de `verificar.js`) y `docs/qa/us-n.md` (informe del `revisor`). La tabla regla → historia → spec → test → commit de **todas** las reglas está en `docs/indice-reglas.md` (generada por `scripts/indices.mjs`, 0 tokens) y su resumen en `generados/trazabilidad.md`.

## Ejemplo completo: E2 R5 «batería mínima del patinete»

| Eslabón | Dónde | Qué dice |
|---|---|---|
| Épica | `docs/epicas/E2.md:47` | R5: un patinete necesita batería ≥ 20 % → `BATERIA_INSUFICIENTE` |
| Historia | issue #20 · `[US-6] Desbloquear un vehículo disponible sin reserva` | generada por el `analista` y publicada por `publicar.mjs` |
| Criterio | `docs/historias/E2.md:177` | `CA7 (E2.R5, E2.Ejemplo "Batería")`: P-018 con 19 % → 409 `BATERIA_INSUFICIENTE` |
| Spec | `openspec/specs/desbloqueo-vehiculos/spec.md:62` | `Requirement: E2.R5` con el `Scenario: CA7` (commit `c36dfcf`, `spec(US-6)`, 02-dic 21:24) |
| Puerta 2 | PR #58 | Approve de MarcosGonzDelRey (03-dic 09:46); `estado(US-6): spec-aprobada` en `0dbf7a5` |
| Código | `apps/api/src/domain/desbloqueo.ts:39` y `:72` | `BATERIA_MINIMA = 20`; commit `3760efb` («dominio: validarDesbloqueo con E2 R1-R5 en orden») |
| Test | `apps/api/src/http/desbloqueo.test.ts:113` | `it('[US-6] CA7 desbloquear P-018 con 19 % se rechaza con BATERIA_INSUFICIENTE')` |
| Verificación | `docs/qa/us-6.json` | `verificar` PASA: 11 de 11 criterios con test, tests intactos desde la spec (`fbeb901`) |
| Revisión | `docs/qa/us-6.md` | `revisor` APROBADO (`b697048`) |
| Puerta 3 | PR #58 | fusionada por JaviMGG (03-dic 12:24), distinto del autor |
| Archivo | `openspec/changes/archive/2026-12-03-us-6-desbloquear-vehiculo-disponible/` | change archivado; su spec queda en `openspec/specs/` como fuente de verdad |

El mismo recorrido se puede seguir para cualquier historia con la tabla de abajo.

## Todas las historias

«Criterios» = criterios de la historia con al menos un test que pasa, según `docs/qa/us-n.json`. Las 29 tienen `verificar` PASA y `revisor` APROBADO.

| Épica | Historia | Issue | PR (puerta 3) | Change archivado | Criterios | Estado |
|---|---|---|---|---|---|---|
| E1 | US-1 Consultar estaciones con su disponibilidad | #9 | #30 | `us-1-consultar-estaciones` | 9/9 | fusionada |
| E1 | US-2 Ver la ficha de una estación | #10 | #34, #55 (404 `NO_ENCONTRADO`, spec en #52) | `us-2-ver-ficha-estacion`, `us-2-no-encontrado` | 6/6 | fusionada |
| E1 | US-3 Buscar vehículos con filtros combinables | #11 | #38 | `us-3-buscar-vehiculos` | 12/12 | fusionada |
| E2 | US-4 Reservar un vehículo | #18 | #104 | `us-4-reservar-un-vehiculo` | 13/13 | fusionada |
| E2 | US-5 Desbloquear un vehículo reservado por mí | #19 | #61 | `us-5-desbloquear-vehiculo-reservado` | 8/8 | fusionada |
| E2 | US-6 Desbloquear un vehículo disponible sin reserva | #20 | #58 | `us-6-desbloquear-vehiculo-disponible` | 11/11 | fusionada |
| E2 | US-7 Devolver un vehículo | #21 | #59 | `us-7-devolver-un-vehiculo` | 16/16 | fusionada |
| E2 | US-8 Caducar reservas y marcar préstamos excedidos | #22 | #60 | `us-8-mantenimiento-reservas-y-excedidos` | 4/4 | fusionada |
| CR1 | US-9 Devolver un patinete en zona libre | #25 | #64 | `us-9-devolver-patinete-en-zona-libre` | 9/9 | fusionada |
| CR1 | US-10 Crear zonas de devolución libre | #26 | #62 | `us-10-zonas-de-devolucion-libre` | 3/3 | fusionada |
| CR1 | US-11 Recoger un vehículo fuera de estación | #27 | #63 | `us-11-recoger-vehiculo-fuera-de-estacion` | 6/6 | fusionada |
| E3 | US-12 Cobrar el importe al devolver | #40 | #48 (spec), #65 (CR1) | `us-12-cobrar-el-importe-al-devolver`, `cr-1-zonas-devolucion-libre` | 16/16 | fusionada |
| E3 | US-13 Cobrar el recargo por exceso | #41 | #91 | `us-13-cobrar-el-recargo-por-exceso` | 4/4 | fusionada |
| E3 | US-14 Contratar un bono | #42 | #92 | `us-14-contratar-un-bono` | 5/5 | fusionada |
| E3 | US-15 Consultar Mi cuenta | #43 | #93 | `us-15-consultar-mi-cuenta` | 4/4 | fusionada |
| E3 | US-16 Bloquear al usuario tras dos excesos | #44 | #94 | `us-16-bloquear-al-usuario-tras-dos` | 5/5 | fusionada |
| E4 | US-17 Reportar una incidencia | #66 | #95 | `us-17-reportar-una-incidencia-sobre-un` | 15/15 | fusionada |
| E4 | US-18 Reportar una incidencia grave | #67 | #96 | `us-18-reportar-una-incidencia-grave-sobre` | 9/9 | fusionada |
| E4 | US-19 Consultar la cola de incidencias | #68 | #97 | `us-19-consultar-la-cola-de-incidencias` | 4/4 | fusionada |
| E4 | US-20 Avanzar el estado de una incidencia | #69 | #98 | `us-20-avanzar-el-estado-de-una` | 6/6 | fusionada |
| E4 | US-21 Resolver una incidencia | #70 | #99 | `us-21-resolver-una-incidencia-y-devolver` | 3/3 | fusionada |
| E4 | US-22 Consultar el panel de flota (+ CR2) | #71 | #90 | `us-22-consultar-el-panel-de-flota` | 4/4 | fusionada |
| CR2 | US-23 Ejecutar el proceso de rebalanceo | #75 | #83 | `us-23-ejecutar-el-proceso-de-rebalanceo` | 11/11 | fusionada |
| CR2 | US-24 Generar tareas de reposición y retirada | #76 | #84 | `us-24-generar-tareas-de-reposicion-y` | 9/9 | fusionada |
| CR2 | US-25 Generar tareas de recogida y recarga | #77 | #85 | `us-25-generar-tareas-de-recogida-y` | 8/8 | fusionada |
| CR2 | US-26 Consultar la cola de tareas | #78 | #86 | `us-26-consultar-la-cola-de-tareas` | 2/2 | fusionada |
| CR2 | US-27 Tomar una tarea | #79 | #87 | `us-27-tomar-una-tarea` | 5/5 | fusionada |
| CR2 | US-28 Completar una tarea de reposición o retirada | #80 | #88 | `us-28-completar-una-tarea-de-reposicion` | 9/9 | fusionada |
| CR2 | US-29 Completar una tarea de recogida o recarga | #81 | #89 | `us-29-completar-una-tarea-de-recogida` | 3/3 | fusionada |

**Total: 219 de 219 criterios con test.** Los changes están en `openspec/changes/archive/2026-12-03-<nombre>/`. Los informes de `verificar` son del momento de la puerta 3; los criterios que CR1 y CR2 añadieron a historias ya cerradas (por ejemplo US-12 CA14–CA17 o US-22 CA9–CA11) tienen su test con el mismo formato `[US-n] CAk`.

## Notas

- **Seguridad por épica:** `docs/qa/seguridad-E1.md` a `seguridad-E4.md`, las cuatro APROBADO. Sus hallazgos se corrigieron en la PR #112 con tests nuevos (sin editar ninguno existente) y los ADR-014 a 016; seguimiento en `docs/qa/seguridad-seguimiento.md`.
- **Una PR por historia:** desde E2, la misma PR sirve de puerta 2 (Approve de otra persona, antes de implementar) y de puerta 3 (fusión, también por otra persona). En E1 aún no era así: #30, #34 y #55 se fusionaron por su autor sin review (ver `lecciones.md`, punto 3), y #48 (spec de US-12) también la fusionó su autor.
- **US-2** tiene dos changes porque el 404 sin `code` se corrigió con un change propio (`us-2-no-encontrado`, ADR-009), no parcheando el código.
