# Índice de memoria

Lee este índice y abre solo la entrada que necesites. Una entrada sin línea aquí no existe (skill `memoria`).
Formato: `[ID] etiquetas | resumen en una línea | ruta`. Las ADR están en `docs/decisiones.md` (sección `## ADR-nnn`).

[ADR-001] stack | Node 22, Express 5, SQLite, React + Vite, Vitest | docs/decisiones.md
[ADR-002] dependencias | Lista cerrada de producción; nada global | docs/decisiones.md
[ADR-003] presupuesto,iteraciones | 50 $ por persona, aviso al 70 %, confirmación al 90 %, 2–3 vueltas | docs/decisiones.md
[ADR-004] errores,api | HTTP asignado por código (tabla en el ADR); la mayoría 409 o 422, pendiente de confirmar con coach | docs/decisiones.md
[ADR-005] errores,agentes | Reintentos acotados, puerta humana, nunca auto-aprobación | docs/decisiones.md
[ADR-006] modelos,coste | Haiku mecánico, Sonnet por defecto, Opus solo auditoría de seguridad | docs/decisiones.md
[ADR-007] reloj,dominio | `now: Date` como parámetro en `domain/` | docs/decisiones.md
[ADR-008] historias,requisitos | Una historia por acción de usuario; cada regla Rn es criterio | docs/decisiones.md
[ADR-009] errores,api | 422 PETICION_INVALIDA y 404 NO_ENCONTRADO cuando la épica no define código | docs/decisiones.md
[ADR-010] puertas,proceso | Sin puerta 1: publicar directo, /spec refina criterios (máx. 2 vueltas), quedan puertas 2 y 3 | docs/decisiones.md
[ADR-011] errores,api | 404 NO_ENCONTRADO también para devolver un préstamo que ya no está en curso | docs/decisiones.md
[ADR-012] reservas,incidencias | Una GRAVE deja la reserva en ANULADA, que no cuenta para ninguna regla | docs/decisiones.md
[ADR-013] openspec,proceso | Archivar la spec tras el APROBADO del revisor y antes de la puerta 3, en la rama de la historia | docs/decisiones.md
[ADR-014] bonos,seguridad | desde como máximo hoy + 60 días (Europe/Madrid); si no, FECHA_NO_PERMITIDA | docs/decisiones.md
[ADR-015] tareas,roles,seguridad | GET /tareas: usuario inexistente 422, rol no OPERARIO 409 ROL_NO_AUTORIZADO | docs/decisiones.md
[ADR-016] rebalanceo,mantenimiento,seguridad | Procesos del sistema sin control de rol; riesgo asumido (127.0.0.1, sin login E0) | docs/decisiones.md
[LEC-001] coste,haiku,analista | Haiku cubre R1–R7 y los ejemplos de E1 a la primera (22 criterios); E2 superada (LEC-003), reevaluar con E3 | .claude/memory/lecciones.md
[LEC-002] scripts,idempotencia,gh | gh --search tiene retraso y duplicó issues; publicar.mjs lee la lista real y filtra | .claude/memory/lecciones.md
[LEC-003] coste,haiku,analista,E2 | Analista real con haiku cubre E2 a la primera (48 criterios, 58 k tokens); sin sonnet; queda E3 | .claude/memory/lecciones.md
[LEC-004] coste,sonnet,haiku,analista,CR1 | Sonnet frente a haiku sobre CR1: 41 frente a 23 criterios y mejor contenido, peor formato; sonnet justificado para CR | .claude/memory/lecciones.md

Reglas de dominio: skill `reglas-dominio` (`.claude/skills/reglas-dominio/SKILL.md`). Épicas: `docs/epicas/`.
