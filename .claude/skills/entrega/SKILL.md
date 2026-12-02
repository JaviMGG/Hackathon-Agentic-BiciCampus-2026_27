---
name: entrega
description: Comprueba que docs/evidencias/ y el guion del pitch estén completos y que las cifras salgan del repo, antes de congelar el código. Úsala al final del día 3, cuando todo esté en main, o cuando alguien pregunte si la entrega está lista.
---
Comprueba la entrega de BiciCampus. Solo lectura: no escribe ni commitea nada. Si algo falta, lo lista y para.

1. **Cifras desde el repo.** Ejecuta `npm run evidencias` y lee `docs/evidencias/generados/cifras.md`. Si el script avisa de fuentes que faltan, anótalas: son parte de la lista de pendientes.

2. **Ficheros obligatorios** (según `docs/evidencias/README.md`):
   - Generados (no editar a mano): `generados/trazabilidad.md`, `generados/cambios-requisitos.md`, `generados/coste.md`, `generados/cifras.md`.
   - Escritos por el equipo: `docs/evidencias/sistema-agentes.md`, `docs/evidencias/cambios-requisitos.md` (reflexión sobre CR1 y CR2), `docs/evidencias/coste.md` (reflexión sobre el coste), `docs/evidencias/lecciones.md`.
   Marca cada uno como existente, vacío (menos de 5 líneas con contenido) o ausente.

3. **Costes por persona.** Debe existir `docs/evidencias/coste-<nombre>.md` para cada uno de los cinco: nacho, marcos, brad, javier, hector. Lista los que faltan. El informe sale de `node .claude/hooks/budget.js report`.

4. **Trazabilidad real.** `generados/trazabilidad.md` debe tener al menos un ejemplo completo (épica → regla → historia → spec → test → commit). Si dice «Ninguna regla tiene historia, spec, test y commit», la entrega no está lista.

5. **Cambios de requisitos.** `docs/plan/cambios-log.md` debe tener una fila por cada CR absorbido (CR1 y CR2). Si no hay filas, falta el paso de `/cambio`.

6. **Guion.** En `docs/pitch/guion.md` no debe quedar ningún marcador `{…}` sin cifra de `cifras.md`. Lista los que quedan. Comprueba que las cifras escritas a mano (si las hay) coinciden con `cifras.md`.

7. **Repo.** En `main` (o en la rama de entrega): `npm test` y `npm run build` en verde, `git status` sin cambios sin commit, y ningún fichero de `.env`, claves o `apps/api/data/bicicampus.db` en git.

8. **Veredicto.** Devuelve una lista corta: LISTA o NO LISTA, y para cada punto fallido, qué falta y quién lo debe aportar (Nacho, Marcos, Brad, Javier o Héctor, según el reparto de la guía). No propongas cifras ni texto para rellenar huecos: eso lo decide el equipo.
