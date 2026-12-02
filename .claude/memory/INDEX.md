# Índice de memoria

Lee este índice y abre solo la entrada que necesites. Las decisiones completas están en `docs/decisiones.md`.

- [ADR-001 · Stack fijado](../../docs/decisiones.md) — Node 22, Express 5, SQLite, React + Vite, Vitest.
- [ADR-002 · Límites de dependencias](../../docs/decisiones.md) — lista cerrada de producción; nada global.
- [ADR-003 · Presupuesto, iteraciones y tiempo](../../docs/decisiones.md) — 50 $ por persona, aviso al 70 %, confirmación al 90 %, 2–3 vueltas de corrección.
- [ADR-004 · Errores de la API](../../docs/decisiones.md) — HTTP asignado por código (tabla en el ADR); la mayoría 409 o 422, pendiente de confirmar con coach.
- [ADR-005 · Errores de los agentes](../../docs/decisiones.md) — reintentos acotados, puerta humana, nunca auto-aprobación.
- [ADR-006 · Modelo por tarea](../../docs/decisiones.md) — Haiku mecánico, Sonnet por defecto, Opus solo auditoría de seguridad.
- [ADR-007 · Hora inyectable](../../docs/decisiones.md) — `now: Date` como parámetro en `domain/`.

Reglas de dominio: skill `reglas-dominio` (`.claude/skills/reglas-dominio/SKILL.md`). Épicas: `docs/epicas/`.
