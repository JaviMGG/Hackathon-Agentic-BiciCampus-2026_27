---
name: memoria
description: Añade una decisión (ADR), convención (CONV) o lección (LEC) a la memoria compartida y su línea en .claude/memory/INDEX.md. Úsala cada vez que el equipo decida algo o aprenda algo medible.
---

# Memoria compartida

Regla de oro: **una entrada sin línea en `INDEX.md` no existe.** Los agentes leen el índice (~20 líneas) y abren solo el fichero que necesitan.

## Dónde va cada tipo

| Tipo | Prefijo | Se escribe en |
|---|---|---|
| Decisión de arquitectura, límites o proceso | `ADR-nnn` | `docs/decisiones.md` (sección `## ADR-nnn · Título`) |
| Convención de trabajo (nombres, formatos) | `CONV-nnn` | `.claude/memory/convenciones.md` (`## CONV-nnn · Título`) |
| Lección aprendida con evidencia (coste, modelo, fallo) | `LEC-nnn` | `.claude/memory/lecciones.md` (`## LEC-nnn · Título`) |

## Pasos

1. Lee `.claude/memory/INDEX.md`. Si ya hay una entrada sobre lo mismo, **actualízala** (o sustitúyela con un ADR nuevo y marca el anterior `Sustituida por ADR-xxx`); no dupliques.
2. Calcula el id: el mayor `nnn` de ese prefijo en el índice + 1, con tres dígitos.
3. Escribe la entrada en su fichero (crea el fichero con un título `# …` si no existe):
   - **ADR:** Estado (Propuesta/Aceptada), Contexto, Decisión, Consecuencias, Límites (formato de `docs/decisiones.md`).
   - **CONV:** la regla en 1–3 frases y un ejemplo.
   - **LEC:** Qué se probó, Resultado (con números: modelo, coste, aciertos), Decisión que se deriva.
4. Añade **una línea** al final de `INDEX.md`, en este formato:

   ```
   [ID] etiquetas | resumen en una línea | ruta
   ```

   Etiquetas en minúscula separadas por coma y sin espacios (`coste,haiku`). Resumen de una línea. Ruta relativa a la raíz del repo.
5. Comprueba con Grep que el id aparece una vez en el índice y una vez como cabecera en su fichero.

## No guardes

Lo que ya está en el código, el historial de git o `CLAUDE.md`; ni secretos ni datos personales.
