# Lecciones

## LEC-001 · Haiku basta para el analista sobre E1

- **Qué se probó:** el analista (`.claude/agents/analista.md`, skill `gherkin`, ADR-008) con **haiku** sobre `docs/epicas/E1.md`, a 2026-12-02. Solo se probó haiku: el criterio para subir a sonnet era «faltan reglas o hay criterios ambiguos dos veces seguidas» y no se dio ni una vez.
- **Resultado:**
  - 3 historias (US-1 consultar estaciones, US-2 ficha de estación, US-3 buscar vehículos), 22 criterios, estimaciones S/S/M. Tiempo: 77 s, 9 llamadas a herramientas, ~45.700 tokens del subagente.
  - Cobertura completa: R1–R7 y los 6 ejemplos de la épica aparecen en algún criterio (comprobado a mano contra E1.md). Valores de batería y docks verificados.
  - Buen criterio: no inventó códigos de error (E1 no tiene; el 404 de ST-09 solo fija el estado) y avisó de lo que la épica no define (`bateriaMin` fuera de 0–100, `tipo` inválido, collation del orden por nombre).
  - Defectos menores: la línea «Reglas que cubre» repite «(sin error)»; US-2 CA4 dice «la estación de P-017» sin nombrarla (ST-06); no hay criterios de `bateriaMin` = 0 y 100.
  - Coste: `budget.js report` solo da el total por sesión y no aísla el subagente (la sesión pasó de 0,34 $ a 0,50 $, incluyendo mi propio trabajo en ese tramo). Cifra fiable del subagente: los tokens de arriba.
- **Decisión:** analista con `model: haiku`. Reevaluar con sonnet si en E2 o E3 (reglas cruzadas entre épicas, orden de errores) falla dos veces seguidas. *Actualización: E2 superada a la primera, ver LEC-003; queda E3.*
- **Límites de la prueba:** se lanzó como agente genérico con haiku siguiendo las instrucciones del analista, no como el agente `analista` con sus herramientas restringidas. E1 es la épica más sencilla (tamaño S).

## LEC-002 · La idempotencia no puede apoyarse en la búsqueda de GitHub

- **Qué se probó:** `scripts/publicar.mjs E1` (entonces `publicar.js`, renombrado al integrar con `main`) (puerta 1, paso 5) ejecutado dos veces seguidas con el borrador en `ESTADO: APROBADO`, a 2026-12-02. La comprobación «¿ya existe el issue?» usaba `gh issue list --search "[US-n] in:title"`.
- **Resultado:**
  - Primera ejecución: creó #9, #10 y #11. Segunda ejecución inmediata: creó otros tres (#12, #13, #14) en vez de omitirlos.
  - Causa: `--search` consulta el índice de búsqueda de GitHub, que se actualiza con retraso. Minutos después seguía devolviendo `[]` incluso para `Consultar in:title`, aunque los issues salían en la lista normal.
  - Pasaba la prueba «sin APROBADO falla» y habría pasado una revisión de código: solo la ejecución real repetida lo destapó.
- **Decisión:** `buscarIssue` lee la lista real (`gh issue list --state all --json number,title --limit 1000`) y filtra por título en el propio script; si hay varios, devuelve el más antiguo. Los duplicados #12–#14 se cerraron como «not planned» con comentario. Verificado: dos ejecuciones seguidas, 0 creados y 3 «ya existe». Regla general: una comprobación de existencia que protege una escritura nunca debe usar una fuente con consistencia eventual.
- **Límites:** la lista se limita a 1000 issues; en un repo mayor habría que paginar.

## LEC-003 · El analista real con haiku cubre E2 a la primera

- **Qué se probó:** el agente `analista` **real** (`.claude/agents/analista.md`: `model: haiku`, `tools: Read, Grep, Write`, sin Bash) lanzado con solo la ruta `docs/epicas/E2.md`, a 2026-12-02. Es la primera vez que se ejecuta con sus herramientas restringidas (LEC-001 lo hizo como agente genérico) y sobre una épica más compleja que E1 (12 reglas, 15 ejemplos, tamaño M).
- **Resultado:**
  - `docs/historias/E2.md`: 5 historias (US-4 a US-8), 48 criterios (12 + 8 + 10 + 14 + 4). Coste: 58.217 tokens del subagente, 11 llamadas a herramientas, 153 s.
  - Verificado a mano contra la épica y la ADR-004: empieza por `ESTADO: PENDIENTE`; R1–R12 y los 15 ejemplos aparecen en la tabla de cobertura; los 9 códigos de error son los literales; los ids siguen a US-3; los valores límite (19/20 %, 4 h y 4 h 01, 09:19/09:21) y los cálculos (⌊10/3⌋, minutos hacia arriba) son correctos; solo creó ese fichero (`git status`).
  - Buen criterio: dejó 5 dudas sin asumir (22:00 exacto, 09:20:00 exacto, usuario bloqueado de E3, proceso de mantenimiento endpoint o tarea, estados que las reglas impiden crear).
  - Matices: aplicó los HTTP de la ADR-004 (422 para `FUERA_DE_SERVICIO`, 409 el resto) sin avisar en el borrador de que esa ADR sigue «Propuesta» y pendiente del coach; US-7 tiene 14 criterios con estimación M, en el límite de la ADR-008; US-8 es una historia técnica con rol «USUARIO».
- **Decisión:** se mantiene `model: haiku` para el analista; no hace falta subir a sonnet con E2. *Actualización: el PR #33 pasó el analista a sonnet; comparación en LEC-004.* Queda por probar E3 y los CR. Pendiente de mejora del agente: que avise en el borrador cuando use una ADR que no está «Aceptada».
- **Límites:** una sola ejecución; la verificación fue manual y no se ha comprobado la calidad de los criterios al implementarlos (puede que se vea en `/spec`).

## LEC-004 · Sonnet frente a haiku para el analista sobre CR1

- **Qué se probó:** el mismo analista (`.claude/agents/analista.md`, skill `gherkin`, ADR-008) sobre `docs/epicas/CR1.md` con los dos modelos, a 2026-12-02. Haiku fue el trabajo real (aprobado y publicado, `docs/historias/CR1.md`); sonnet se lanzó después como prueba de comparación y su borrador se guardó en `docs/evidencias/analista-cr1-sonnet.md`. Contexto: el PR #33 cambió el analista de haiku a sonnet por ADR-006 («requisitos → Sonnet»), sin comparación previa. Una sola ejecución por modelo: el resultado es orientativo.
- **Resultado:**

  | | Haiku | Sonnet |
  |---|---|---|
  | Historias / criterios | 8 / 23 | 9 / 41 |
  | Tokens del subagente | 63.444 | 46.486 |
  | Tiempo | 134 s | 125 s |
  | Cobertura de C1–C8 y de los 6 ejemplos | completa | completa |
  | Orden de validación al devolver | cobertura inflada: ningún criterio lo prueba | 4 criterios que prueban cada par de la cadena |
  | Tope diario y recargo (C5) | criterio vago, sin valores (no leyó E3) | valores reales de E3 (6,00 €, 5,00 €), con casos en el límite |
  | Datos semilla concretos (u5 GESTOR, ST-06) | genérico («un usuario GESTOR») | exacto, verificado contra E0 y E1 |
  | Formato de `Modifica: US-n` | antes del encabezado (lo que espera `publicar.mjs`) | después del encabezado: `publicar` lo tomaría por historia normal y la omitiría |
  | Numeración de CA en historias modificadas | continúa (CA15, CA13…) | reinicia en CA1: choca con los `[US-n] CAk` ya existentes |
  | Partición de historias (ADR-008) | 3 nuevas por acción | separa el recargo (C5) en una historia aparte: es partir por regla |

  - Coste: por precios de `.claude/hints/modelos-y-presupuesto.md` (haiku 0,10/0,50, sonnet 2/10 USD por millón de tokens) y suponiendo 80 % entrada / 20 % salida (no medido), unos 0,01 $ frente a unos 0,17 $.
  - Verificado a mano: ningún dato de sonnet es inventado; los valores salen de E0, E1 y E3.
- **Decisión:** el contenido de sonnet es claramente mejor cuando la épica cruza otras (CR1 usa E1, E2 y E3), así que el cambio del PR #33 queda **justificado con evidencia para CR**; para épicas simples como E1 y E2 haiku bastó (LEC-001 y LEC-003). Los dos defectos de formato de sonnet vienen de que `analista.md` no precisa dónde va `Modifica:` ni cómo se numeran los CA al modificar: se corrigen aclarando el agente y haciendo que `publicar.mjs` acepte ambas posiciones, no volviendo a haiku.
- **Límites:** una ejecución por modelo y una sola épica; no se comparó sonnet en E1/E2/E3. El coste en dólares es una estimación.
- **Confirmación con CR2 (2026-12-02):** el analista ya en sonnet (PR #33) procesó CR2 (8 historias, 49 criterios, 39.303 tokens, 110 s) con contenido correcto (reglas W1–W11 y los 8 ejemplos cubiertos, límites y cálculos verificados) y **repitió los dos defectos de formato**: `Modifica: US-22` después del encabezado y CA reiniciados en CA1 (colisión con los de E4). Confirma que la causa está en `analista.md`, no en el modelo. Se corrigió el agente (reglas exactas de `Modifica:`), `publicar.mjs` acepta ambas posiciones y comprueba antes de crear nada que existan los issues de las historias modificadas (así no queda una publicación a medias), y `scripts/publicar.test.mjs` fija el comportamiento. Hallazgo adicional: E3 usa `Modifica: US-7 (nota…)` en historias nuevas como nota informativa; el parser solo reconoce la marca exacta `Modifica: US-n` sola en su línea.
