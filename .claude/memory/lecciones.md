# Lecciones

## LEC-001 · Haiku basta para el analista sobre E1

- **Qué se probó:** el analista (`.claude/agents/analista.md`, skill `gherkin`, ADR-008) con **haiku** sobre `docs/epicas/E1.md`, a 2026-12-02. Solo se probó haiku: el criterio para subir a sonnet era «faltan reglas o hay criterios ambiguos dos veces seguidas» y no se dio ni una vez.
- **Resultado:**
  - 3 historias (US-1 consultar estaciones, US-2 ficha de estación, US-3 buscar vehículos), 22 criterios, estimaciones S/S/M. Tiempo: 77 s, 9 llamadas a herramientas, ~45.700 tokens del subagente.
  - Cobertura completa: R1–R7 y los 6 ejemplos de la épica aparecen en algún criterio (comprobado a mano contra E1.md). Valores de batería y docks verificados.
  - Buen criterio: no inventó códigos de error (E1 no tiene; el 404 de ST-09 solo fija el estado) y avisó de lo que la épica no define (`bateriaMin` fuera de 0–100, `tipo` inválido, collation del orden por nombre).
  - Defectos menores: la línea «Reglas que cubre» repite «(sin error)»; US-2 CA4 dice «la estación de P-017» sin nombrarla (ST-06); no hay criterios de `bateriaMin` = 0 y 100.
  - Coste: `budget.js report` solo da el total por sesión y no aísla el subagente (la sesión pasó de 0,34 $ a 0,50 $, incluyendo mi propio trabajo en ese tramo). Cifra fiable del subagente: los tokens de arriba.
- **Decisión:** analista con `model: haiku`. Reevaluar con sonnet si en E2 o E3 (reglas cruzadas entre épicas, orden de errores) falla dos veces seguidas.
- **Límites de la prueba:** se lanzó como agente genérico con haiku siguiendo las instrucciones del analista, no como el agente `analista` con sus herramientas restringidas. E1 es la épica más sencilla (tamaño S).

## LEC-002 · La idempotencia no puede apoyarse en la búsqueda de GitHub

- **Qué se probó:** `scripts/publicar.mjs E1` (entonces `publicar.js`, renombrado al integrar con `main`) (puerta 1, paso 5) ejecutado dos veces seguidas con el borrador en `ESTADO: APROBADO`, a 2026-12-02. La comprobación «¿ya existe el issue?» usaba `gh issue list --search "[US-n] in:title"`.
- **Resultado:**
  - Primera ejecución: creó #9, #10 y #11. Segunda ejecución inmediata: creó otros tres (#12, #13, #14) en vez de omitirlos.
  - Causa: `--search` consulta el índice de búsqueda de GitHub, que se actualiza con retraso. Minutos después seguía devolviendo `[]` incluso para `Consultar in:title`, aunque los issues salían en la lista normal.
  - Pasaba la prueba «sin APROBADO falla» y habría pasado una revisión de código: solo la ejecución real repetida lo destapó.
- **Decisión:** `buscarIssue` lee la lista real (`gh issue list --state all --json number,title --limit 1000`) y filtra por título en el propio script; si hay varios, devuelve el más antiguo. Los duplicados #12–#14 se cerraron como «not planned» con comentario. Verificado: dos ejecuciones seguidas, 0 creados y 3 «ya existe». Regla general: una comprobación de existencia que protege una escritura nunca debe usar una fuente con consistencia eventual.
- **Límites:** la lista se limita a 1000 issues; en un repo mayor habría que paginar.
