---
name: gherkin
description: Plantilla para convertir reglas de una épica en criterios de aceptación Gherkin con su código de error. Úsala al escribir o revisar historias.
---

# Criterios de aceptación Gherkin

Convierte las reglas numeradas de una épica en criterios. Granularidad de las historias: ADR-008 (una por acción de usuario; cada regla de la acción es criterio).

## Formato

```gherkin
Escenario: CAk (Ex.Rn) <nombre corto>
  Dado <contexto, incluida la hora si importa>
  Cuando <acción con datos concretos>
  Entonces <resultado: estado HTTP, código de error literal o cambio de estado>
```

- `CAk` es correlativo dentro de la historia. `(Ex.Rn)` cita la regla de la épica: es lo que usa `scripts/indices.js` para la trazabilidad. Si cubre varias, `(E2.R1, E2.R2)`.
- Un ejemplo de la tabla «Ejemplos para los tests de aceptación» sin regla numerada cita la épica y el nombre del caso: `(E2.Ejemplo "Noche")`.

## Por cada regla Rn

1. Un criterio de **éxito** y uno de **error**.
2. En el error, el **código literal** de la épica (`BATERIA_INSUFICIENTE`, no «error de batería») y el estado HTTP que da la **tabla de la ADR-004 para ese código** (no lo deduzcas: 422 = petición inválida en sí misma, 409 = choca con el estado actual). Si el código no está en la tabla, escribe «HTTP pendiente ADR-004» y no inventes uno.
3. Si hay **umbral** (20 %, 10 min, 4 h, 06:59/07:00, 22:00, 6 €), un criterio **en el valor límite** y otro justo al otro lado.
4. Si la épica dice «si fallan varias, la primera de la tabla», un criterio donde fallen dos y se devuelva la primera.
5. Si no hay regla, pero hay un ejemplo numérico en la épica, copia sus **valores exactos**.

## Datos y hora

- Usa los usuarios y datos semilla de E0/E1 (u1, B-001, P-017…).
- Fija siempre el reloj (p. ej. «martes 1-dic-2026, 09:10»); nunca «ahora».
- Importes en céntimos o con el formato de la épica; minutos redondeados hacia arriba.

## Prohibido

- Inventar códigos, reglas o umbrales que no estén en la épica.
- Criterios sin regla ni ejemplo detrás.
- Pasos vagos («funciona correctamente»): el «Entonces» debe poder comprobarse en un test.

## Ejemplo trabajado: E2 R5 (patinete con batería ≥ 20 %)

```gherkin
Escenario: CA1 (E2.R5) Patinete con 19 % de batería se rechaza
  Dado el reloj en martes 1-dic-2026, 09:10 y el patinete P-018 con batería 19 %
  Cuando u1 desbloquea P-018
  Entonces responde 409 con { code: "BATERIA_INSUFICIENTE" }

Escenario: CA2 (E2.R5) Patinete con 20 % de batería se acepta (valor límite)
  Dado el reloj en martes 1-dic-2026, 09:10 y el patinete P-017 con batería 20 %
  Cuando u1 desbloquea P-017
  Entonces responde 201 con un código de préstamo BC-XXXX y P-017 queda EN_USO

Escenario: CA3 (E2.R5) Una bici no se ve afectada por la regla de batería
  Dado la bici B-001, que no tiene batería (null)
  Cuando u1 desbloquea B-001
  Entonces responde 201

Escenario: CA4 (E2.R4, E2.R5) Si fallan R4 y R5, se devuelve la primera de la tabla
  Dado el reloj en martes 1-dic-2026, 09:10, u1 con B-001 EN_USO y el patinete P-018 DISPONIBLE con batería 19 %
  Cuando u1 desbloquea P-018
  Entonces responde 409 con { code: "PRESTAMO_ACTIVO" }
```

El CA4 sale del paso 4: R5 es la última regla de la tabla de E2, así que un criterio con R4 y R5 fallando a la vez demuestra el orden.
