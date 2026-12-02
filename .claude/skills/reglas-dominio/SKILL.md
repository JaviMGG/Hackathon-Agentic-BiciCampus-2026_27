---
name: reglas-dominio
description: Convenciones transversales de dominio de BiciCampus (dinero, hora, zona horaria, redondeo, orden de errores y códigos HTTP). Úsala al implementar o testear cualquier regla de negocio, cálculo de importe o tiempo, o al devolver un error de negocio desde la API.
---

# Reglas de dominio: convenciones transversales

Esta skill solo recoge lo que vale para todas las épicas. Las reglas concretas de cada épica **no están aquí**.

## Dónde están las reglas

- **Fuente de verdad:** `docs/epicas/Ex.md` (E0–E4 base, después CR1 y CR2). Son copias íntegras de la wiki del evento: **las épicas no se editan**.
- Si una regla de esta skill no coincide con su épica, manda la épica y se corrige esta skill.
- Un cambio de requisitos (CR) puede modificar reglas transversales o concretas. Tras cada CR se revisa esta skill.
- Para localizar la regla de una historia: primero identifica su épica en `docs/historias/`. Cuando exista `docs/indice-reglas.md` (lo genera `scripts/indices.js`, todavía no existe), busca ahí con `grep "US-n"`.
- Cita siempre el origen de una regla con su épica y su número: `E2 R6`, `E3 R3`.

## Convenciones transversales

- **Importes** en céntimos, como enteros. Nunca coma flotante. Se muestran en euros con coma decimal.
- **Hora** inyectada como parámetro `now: Date`. Ninguna regla de dominio lee el reloj (ADR-007 en `docs/decisiones.md`).
- **Zona horaria:** `Europe/Madrid`. El día natural y los horarios se calculan en esa zona.
- **Minutos:** se redondean hacia arriba a partir de la duración real.
- **Varias reglas incumplidas a la vez:** se devuelve el error de la primera regla de la tabla de la épica.

## Errores de negocio

- Cuerpo siempre `{ "code": "...", "message": "..." }`, con el código literal de la épica. Los códigos son contrato: no se inventan ni se renombran.
- **Códigos genéricos (ADR-009)**, solo cuando la épica no define uno para el caso: petición mal formada → `422 { "code": "PETICION_INVALIDA", ... }`; recurso inexistente → `404 { "code": "NO_ENCONTRADO", ... }`. Nunca respondas un error sin `code`.
- **El HTTP se asigna por código**, no por categoría. La tabla completa está en ADR-004 de `docs/decisiones.md` (entrada en `.claude/memory/INDEX.md`). Ahí se consulta el estado de cada código; no lo deduzcas de esta skill.
- El estado de cada código está **pendiente de confirmar con un coach**. Hasta entonces, tanto los tests como la implementación lo tratan como provisional y no lo dan por contrato.
- Los tests comprueban siempre el `code`. El estado HTTP se lee del mapa de código, no de un número escrito a mano.
- El frontend decide según `code`, no según el estado HTTP.
