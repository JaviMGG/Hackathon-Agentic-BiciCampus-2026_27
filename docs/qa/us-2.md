VEREDICTO: APROBADO
Historia: US-2 · verificar: PASA · spec: 851cf93

## Hallazgos
Ninguno.

## Revisado
- Intención de la spec: CA6 se cumple en el código: `apps/api/src/http/estaciones.ts:21` devuelve 404 con `{ code: 'NO_ENCONTRADO', message }` cuando `obtenerFicha` devuelve `null` (estación inexistente o inactiva, E1.R1). El test CA6 (`estaciones-ficha.test.ts:99-108`) cubre ST-99 (inexistente) y ST-09 (inactiva) y comprueba estado 404, el `code` literal y que `message` es string. CA1-CA5 sin cambios (`testsIntactos: true`, `modificados: []`). El único cambio de producción desde la spec es esa línea, coherente con `proposal.md` y `design.md`.
- Casos límite: el 404 es idéntico para inexistente e inactiva (E1.R1). Un `:id` con formato inválido sigue en 404 (fuera de alcance según el proposal). CA4 (batería 20 %) y CA5 (orden por id) no se tocan y pasan.
- Pureza de domain/: sin `Date.now`, `new Date()` sin argumentos, `Math.random`, `process.`, `fs.` ni `fetch(` en código; este change no toca `domain/`.
- 409/422 y códigos: `NO_ENCONTRADO` está en el contrato de verificar, sin códigos desconocidos. 404 + `{ code, message }` cumple ADR-004 y ADR-009.
- ADR: sin contradicciones; ADR-009 (Aceptada) prevé este change. Puertas del JSON en `true`; vitest 47/47 (api) y 1/1 (web); `npm audit` 0 vulnerabilidades.
- No verificable: el diff desde `specSha` arrastra ficheros de documentación y agentes ajenos a US-2 por la historia de la rama; no afectan al código de producción. Nota desfasada en `docs/historias/E1.md:184` («Sin códigos de error»), superada por ADR-009; es documentación, no hallazgo.
