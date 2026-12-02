# Informe del revisor · US-3

VEREDICTO: RECHAZADO
Historia: US-3 · verificar: PASA · spec: 91784ef
Informe del agente `revisor` (paso 7), guardado por el orquestador.

## Hallazgos

1. `apps/api/src/http/vehiculos.ts:21` · Validación de la query (ADR-004): la respuesta 422 por parámetros inválidos es `{ message }` y no lleva `code`.
   **Esperado:** ADR-004 (`docs/decisiones.md:53`) fija que el cuerpo de error es siempre `{ "code": "...", "message": "..." }`. Debe incluir un `code` para el fallo de validación. La épica no define ninguno, así que hay que decidirlo y dejarlo en ADR-004 o en la épica antes de aprobar. No se puede inventar sin registrarlo. Falta además un test que fije este comportamiento. Esa laguna está declarada en `proposal.md`, pero eso no hace que cumpla el ADR.

## Revisado

- **Intención de la spec:** CA1–CA11 están cubiertos en `domain/vehiculos.ts`. `bateriaMin` implica patinete con batería no nula y comparación `>=`. R1 oculta las estaciones inactivas y deja pasar los `FUERA_DE_ESTACION`, que no tienen estación. `soloDisponibles` equivale a `estado === DISPONIBLE` (C4). El filtro `estado` cubre C8, y `zonaId` se devuelve. R6 sale de `vehiculoFicha`. R7 ordena por id. Los 11 criterios tienen test en passed y no hay huérfanos.
- **Casos límite:** el filtro de batería usa `>=`, así que 20 incluye a P-017 y 21 lo excluye. Las bicis con `bateriaMin` quedan fuera. La query valida `bateriaMin` como entero de 0 a 100 con regex. Si se combinan `soloDisponibles` y `estado`, ambos se aplican con Y.
- **Pureza de `domain/`:** sin hits de `Date.now`, `new Date`, `Math.random`, `process.`, `fs.` ni `fetch` en el diff de `domain/`. El acceso a BD está en `application/`.
- **409/422 y códigos:** el 422 es correcto como estatus. Falta el `code`, ver hallazgo 1. `codigosDesconocidos` está vacío.
- **ADR:** ADR-007 se respeta (capas http → application → domain). ADR-005 se respeta (`testsIntactos` es true). ADR-004 se contradice en el cuerpo del 422.
- **No verificable:** `npm audit` tiene 2 vulnerabilidades críticas y 2 altas, en dependencias de herramientas, fuera de este diff.
