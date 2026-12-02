ESTADO: PENDIENTE

# Historias de CR2 · Rebalanceo y tareas del operario

Códigos HTTP según ADR-004: `ROL_NO_AUTORIZADO`, `VEHICULO_NO_DISPONIBLE` y `ESTACION_LLENA` son 409. `CUPO_OPERARIO` y `VEHICULOS_INSUFICIENTES` no aparecen en la tabla de ADR-004: sus criterios escriben «HTTP pendiente ADR-004». W1 no define respuesta fuera de horario (código «—»): los criterios solo exigen que no se creen tareas.

Datos y reloj: martes 1-dic-2026, 09:00 salvo indicación. Usuarios de E0: u1 (USUARIO), u4 (OPERARIO), u5 (GESTOR).

## [US-23] Ejecutar el proceso de rebalanceo

Parte de la épica CR2 · fichero: docs/epicas/CR2.md

**Historia.** Como **OPERARIO** quiero **que el proceso de rebalanceo se ejecute en horario, sin duplicar ni dejar obsoletas las tareas** para **tener una cola fiable sin cron externo**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR2.W1) El proceso se ejecuta dentro de horario
  Dado el reloj en martes 1-dic-2026, 09:00 y ST-07 (capacidad 12) con 2 reservables
  Cuando se ejecuta el proceso de rebalanceo
  Entonces se evalúan las estaciones activas y existe una tarea REPONER para ST-07

Escenario: CA2 (CR2.W1) A las 06:59 no se ejecuta (valor límite)
  Dado el reloj en martes 1-dic-2026, 06:59 y ST-07 con 2 reservables
  Cuando se ejecuta el proceso de rebalanceo
  Entonces no se crea ninguna tarea

Escenario: CA3 (CR2.W1) A las 07:00 sí se ejecuta (valor límite)
  Dado el reloj en martes 1-dic-2026, 07:00 y ST-07 con 2 reservables
  Cuando se ejecuta el proceso de rebalanceo
  Entonces existe una tarea REPONER para ST-07

Escenario: CA4 (CR2.W1) A las 22:01 no se ejecuta
  Dado el reloj en martes 1-dic-2026, 22:01 y ST-07 con 2 reservables
  Cuando se ejecuta el proceso de rebalanceo
  Entonces no se crea ninguna tarea

Escenario: CA5 (CR2.W1) Una estación inactiva no se evalúa
  Dado el reloj en martes 1-dic-2026, 09:00 y la estación ST-09 inactiva con 0 reservables
  Cuando se ejecuta el proceso de rebalanceo
  Entonces no se crea ninguna tarea para ST-09

Escenario: CA6 (CR2.W5, CR2.Ejemplo "Doble ejecución") Dos ejecuciones seguidas no duplican tareas
  Dado el reloj en martes 1-dic-2026, 09:00 y ST-07 con 2 reservables
  Cuando se ejecuta el proceso de rebalanceo dos veces seguidas
  Entonces hay una sola tarea REPONER para ST-07 y una sola por cada otro par tipo-estación o tipo-vehículo

Escenario: CA7 (CR2.W5) Una tarea ASIGNADA también impide duplicar
  Dado una tarea REPONER de ST-07 en estado ASIGNADA y ST-07 con 2 reservables
  Cuando se ejecuta el proceso de rebalanceo
  Entonces no se crea otra tarea REPONER para ST-07

Escenario: CA8 (CR2.W5) Con la anterior HECHA se puede crear una nueva
  Dado una tarea REPONER de ST-07 en estado HECHA y ST-07 con 2 reservables
  Cuando se ejecuta el proceso de rebalanceo
  Entonces se crea una nueva tarea REPONER PENDIENTE para ST-07

Escenario: CA9 (CR2.W10, CR2.Ejemplo "Cancelación") Una tarea PENDIENTE sin condición pasa a CANCELADA
  Dado una tarea REPONER PENDIENTE de ST-07 y varios usuarios devuelven bicis en ST-07 hasta superar el 25 % de reservables
  Cuando se ejecuta el proceso de rebalanceo
  Entonces la tarea pasa a CANCELADA

Escenario: CA10 (CR2.W10) Una tarea ASIGNADA no se toca
  Dado una tarea REPONER ASIGNADA de ST-07 y ST-07 con reservables por encima del 25 %
  Cuando se ejecuta el proceso de rebalanceo
  Entonces la tarea sigue ASIGNADA

Escenario: CA11 (CR2.W10) Si la condición sigue, la tarea PENDIENTE se mantiene
  Dado una tarea REPONER PENDIENTE de ST-07 y ST-07 con 2 reservables
  Cuando se ejecuta el proceso de rebalanceo
  Entonces la tarea sigue PENDIENTE
```

**Reglas de la épica que cubre:** CR2 W1, CR2 W5, CR2 W10

**Estimación:** M

---

## [US-24] Generar tareas de reposición y retirada de bicis

Parte de la épica CR2 · fichero: docs/epicas/CR2.md · Usa la disponibilidad de E1.

**Historia.** Como **OPERARIO** quiero **que el proceso cree tareas REPONER y RETIRAR por urgencia** para **atender las estaciones vacías o llenas**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR2.W2, CR2.W6, CR2.Ejemplo 1) ST-07 con 2 reservables genera REPONER MEDIA
  Dado el reloj en martes 1-dic-2026, 09:00 y ST-07 (capacidad 12) con 2 reservables
  Cuando se ejecuta el proceso de rebalanceo
  Entonces se crea una tarea REPONER para ST-07 con cantidad 4 (⌈6⌉ − 2) y prioridad MEDIA

Escenario: CA2 (CR2.W2, CR2.W6, CR2.Ejemplo 1) ST-07 con 0 reservables genera REPONER ALTA
  Dado el reloj en martes 1-dic-2026, 09:00 y ST-07 con 0 reservables
  Cuando se ejecuta el proceso de rebalanceo
  Entonces se crea una tarea REPONER para ST-07 con cantidad 6 y prioridad ALTA

Escenario: CA3 (CR2.W2) Con 3 reservables de 12 (25 % exacto) no se crea tarea (valor límite)
  Dado ST-07 (capacidad 12) con 3 reservables
  Cuando se ejecuta el proceso de rebalanceo
  Entonces no se crea tarea REPONER para ST-07

Escenario: CA4 (CR2.W2) Comparación con el valor exacto: 3 reservables de 14 sí genera tarea
  Dado ST-02 (capacidad 14) con 3 reservables (25 % × 14 = 3,5)
  Cuando se ejecuta el proceso de rebalanceo
  Entonces se crea una tarea REPONER para ST-02 con cantidad 4 (⌈7⌉ − 3)

Escenario: CA5 (CR2.W2) Con 4 reservables de 14 no se crea tarea (otro lado del límite)
  Dado ST-02 (capacidad 14) con 4 reservables
  Cuando se ejecuta el proceso de rebalanceo
  Entonces no se crea tarea REPONER para ST-02

Escenario: CA6 (CR2.W3, CR2.W6, CR2.Ejemplo 2) ST-02 con 1 dock libre genera RETIRAR MEDIA
  Dado el reloj en martes 1-dic-2026, 09:00 y ST-02 (capacidad 14) con 13 vehículos presentes (1 dock libre)
  Cuando se ejecuta el proceso de rebalanceo
  Entonces se crea una tarea RETIRAR para ST-02 con cantidad 3 (⌈3,5⌉ − 1) y prioridad MEDIA

Escenario: CA7 (CR2.W3, CR2.W6) Sin ningún dock libre la prioridad es ALTA
  Dado ST-07 (capacidad 12) con 12 vehículos presentes (0 docks libres)
  Cuando se ejecuta el proceso de rebalanceo
  Entonces se crea una tarea RETIRAR para ST-07 con cantidad 3 (⌈3⌉ − 0) y prioridad ALTA

Escenario: CA8 (CR2.W3) Con 2 docks libres de 14 no se crea tarea (otro lado del límite)
  Dado ST-02 (capacidad 14) con 2 docks libres (10 % × 14 = 1,4)
  Cuando se ejecuta el proceso de rebalanceo
  Entonces no se crea tarea RETIRAR para ST-02

Escenario: CA9 (CR2.W3) Con docks libres igual al 10 % exacto no se crea tarea (valor límite)
  Dado una estación de capacidad 20 con 2 docks libres
  Cuando se ejecuta el proceso de rebalanceo
  Entonces no se crea tarea RETIRAR para esa estación
```

**Reglas de la épica que cubre:** CR2 W2, CR2 W3, CR2 W6 (prioridad ALTA/MEDIA)

**Estimación:** M

---

## [US-25] Generar tareas de recogida y recarga de vehículos

Parte de la épica CR2 · fichero: docs/epicas/CR2.md · Usa CR1 (FUERA_DE_ESTACION) y E1 R6.

**Historia.** Como **OPERARIO** quiero **que el proceso cree tareas RECOGER y RECARGAR** para **recuperar los vehículos tirados y recargar los patinetes sin batería**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR2.W4, CR2.W6) Un vehículo FUERA_DE_ESTACION genera RECOGER BAJA
  Dado el reloj en martes 1-dic-2026, 09:00 y un patinete FUERA_DE_ESTACION en la zona Z-01
  Cuando se ejecuta el proceso de rebalanceo
  Entonces se crea una tarea RECOGER con vehiculoId de ese patinete, estacionId null y prioridad BAJA

Escenario: CA2 (CR2.W4, CR2.W6, CR2.Ejemplo 4) P-018 con 19 % genera RECARGAR BAJA
  Dado el reloj en martes 1-dic-2026, 09:00 y P-018 DISPONIBLE en estación con batería 19 %
  Cuando se ejecuta el proceso de rebalanceo
  Entonces se crea una tarea RECARGAR para P-018 con prioridad BAJA

Escenario: CA3 (CR2.W4, CR2.Ejemplo 4) P-017 con 20 % no genera RECARGAR (valor límite)
  Dado P-017 DISPONIBLE en estación con batería 20 %
  Cuando se ejecuta el proceso de rebalanceo
  Entonces no se crea tarea RECARGAR para P-017

Escenario: CA4 (CR2.W4) Un patinete con batería baja que no está DISPONIBLE no genera RECARGAR
  Dado un patinete EN_USO con batería 10 %
  Cuando se ejecuta el proceso de rebalanceo
  Entonces no se crea tarea RECARGAR para ese patinete

Escenario: CA5 (CR2.W4) Una bici (batería null) no genera RECARGAR
  Dado la bici B-001 DISPONIBLE con batería null
  Cuando se ejecuta el proceso de rebalanceo
  Entonces no se crea tarea RECARGAR para B-001

Escenario: CA6 (CR2.W4) Se crea una RECOGER por cada vehículo fuera de estación
  Dado dos vehículos FUERA_DE_ESTACION
  Cuando se ejecuta el proceso de rebalanceo
  Entonces se crean dos tareas RECOGER, una por vehículo

Escenario: CA7 (CR2.W5) No se duplica una RECOGER abierta del mismo vehículo
  Dado un vehículo FUERA_DE_ESTACION con una tarea RECOGER PENDIENTE
  Cuando se ejecuta el proceso de rebalanceo
  Entonces sigue habiendo una sola tarea RECOGER para ese vehículo

Escenario: CA8 (CR2.W5) No se duplica una RECARGAR abierta del mismo vehículo
  Dado P-018 con batería 19 % y una tarea RECARGAR ASIGNADA
  Cuando se ejecuta el proceso de rebalanceo
  Entonces no se crea otra tarea RECARGAR para P-018
```

**Reglas de la épica que cubre:** CR2 W4, CR2 W5 (por vehículo), CR2 W6 (prioridad BAJA)

**Estimación:** S

---

## [US-26] Consultar la cola de tareas ordenada por urgencia

Parte de la épica CR2 · fichero: docs/epicas/CR2.md

**Historia.** Como **OPERARIO** quiero **ver la cola de tareas ordenada por prioridad y antigüedad** para **atender primero lo más urgente**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR2.W6) La cola se ordena por prioridad
  Dado tareas PENDIENTE: una BAJA, una ALTA y una MEDIA
  Cuando u4 consulta la cola de tareas
  Entonces el orden es ALTA, MEDIA, BAJA

Escenario: CA2 (CR2.W6) A igual prioridad, la más antigua va primero
  Dado dos tareas MEDIA PENDIENTE con creadaEn distinto
  Cuando u4 consulta la cola de tareas
  Entonces la de creadaEn más antiguo aparece antes
```

**Reglas de la épica que cubre:** CR2 W6 (ordenación)

**Estimación:** S

---

## [US-27] Tomar una tarea

Parte de la épica CR2 · fichero: docs/epicas/CR2.md

**Historia.** Como **OPERARIO** quiero **tomar una tarea pendiente** para **responsabilizarme de ella**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR2.W7) u4 toma una tarea PENDIENTE
  Dado una tarea REPONER PENDIENTE de ST-07 y u4 sin tareas ASIGNADA
  Cuando u4 toma la tarea
  Entonces la tarea pasa a ASIGNADA con asignadaA u4

Escenario: CA2 (CR2.W7) u4 con 2 tareas ASIGNADA puede tomar la tercera (valor límite)
  Dado u4 con 2 tareas ASIGNADA y una tarea PENDIENTE
  Cuando u4 toma la tarea
  Entonces la tarea pasa a ASIGNADA y u4 tiene 3

Escenario: CA3 (CR2.W7, CR2.Ejemplo 7) u4 con 3 tareas ASIGNADA no puede tomar una cuarta
  Dado u4 con 3 tareas ASIGNADA y una tarea PENDIENTE
  Cuando u4 toma la tarea
  Entonces responde con { code: "CUPO_OPERARIO" } (HTTP pendiente ADR-004) y la tarea sigue PENDIENTE

Escenario: CA4 (CR2.W7, CR2.Ejemplo 7) Un USUARIO no puede tomar tareas
  Dado una tarea PENDIENTE
  Cuando u1 (rol USUARIO) toma la tarea
  Entonces responde 409 con { code: "ROL_NO_AUTORIZADO" } y la tarea sigue PENDIENTE

Escenario: CA5 (CR2.W7) Si fallan rol y cupo, se devuelve la primera de la tabla
  Dado un usuario con rol USUARIO y 3 tareas ASIGNADA, y una tarea PENDIENTE
  Cuando ese usuario toma la tarea
  Entonces responde 409 con { code: "ROL_NO_AUTORIZADO" }
```

**Reglas de la épica que cubre:** CR2 W7 (ROL_NO_AUTORIZADO, CUPO_OPERARIO)

**Estimación:** S

---

## [US-28] Completar una tarea de reposición o retirada

Parte de la épica CR2 · fichero: docs/epicas/CR2.md · Aplica la regla de estación llena de E2 R9.

**Historia.** Como **OPERARIO** quiero **completar una tarea REPONER o RETIRAR indicando los vehículos movidos** para **equilibrar las estaciones**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR2.W8, CR2.W9, CR2.Ejemplo 5) Completar REPONER con 4 bicis de ST-01
  Dado una tarea REPONER ASIGNADA a u4 de ST-07 (2 vehículos presentes) y 4 bicis DISPONIBLE en ST-01
  Cuando u4 completa la tarea con { origenId: "ST-01", vehiculoIds: [las 4 bicis] }
  Entonces la tarea pasa a HECHA, ST-07 pasa a tener 6 vehículos y ST-01 a 6 bicis

Escenario: CA2 (CR2.W8) Completar RETIRAR mueve los vehículos fuera
  Dado una tarea RETIRAR ASIGNADA a u4 de ST-02 y 3 vehículos DISPONIBLE en ST-02 y ST-07 con docks libres
  Cuando u4 completa la tarea con { destinoId: "ST-07", vehiculoIds: [los 3 vehículos] }
  Entonces la tarea pasa a HECHA, ST-02 pierde 3 vehículos y ST-07 los gana

Escenario: CA3 (CR2.W8, CR2.W9, CR2.Ejemplo 6) Destino sin docks suficientes
  Dado una tarea REPONER ASIGNADA de ST-07 con 11 vehículos presentes
  Cuando u4 la completa con 2 vehículos DISPONIBLE de ST-01
  Entonces responde 409 con { code: "ESTACION_LLENA" } (11 + 2 > 12) y la tarea sigue ASIGNADA

Escenario: CA4 (CR2.W9) Con docks libres justos para todos se acepta (valor límite)
  Dado una tarea REPONER ASIGNADA de ST-07 con 11 vehículos presentes
  Cuando u4 la completa con 1 vehículo DISPONIBLE de ST-01
  Entonces la tarea pasa a HECHA y ST-07 tiene 12 vehículos

Escenario: CA5 (CR2.W8, CR2.W9) Hace falta al menos 1 vehículo
  Dado una tarea REPONER ASIGNADA de ST-07
  Cuando u4 la completa con { origenId: "ST-01", vehiculoIds: [] }
  Entonces responde con { code: "VEHICULOS_INSUFICIENTES" } (HTTP pendiente ADR-004) y la tarea sigue ASIGNADA

Escenario: CA6 (CR2.W8) Un vehículo no DISPONIBLE se rechaza
  Dado una tarea REPONER ASIGNADA de ST-07 y una bici RESERVADO en ST-01
  Cuando u4 la completa con esa bici en vehiculoIds
  Entonces responde 409 con { code: "VEHICULO_NO_DISPONIBLE" } y ST-07 no cambia

Escenario: CA7 (CR2.W9) Un vehículo que no está en la estación de origen se rechaza
  Dado una tarea REPONER ASIGNADA de ST-07 y una bici DISPONIBLE en ST-02
  Cuando u4 la completa con { origenId: "ST-01", vehiculoIds: [esa bici] }
  Entonces responde 409 con { code: "VEHICULO_NO_DISPONIBLE" } y la tarea sigue ASIGNADA

Escenario: CA8 (CR2.W8) Si fallan varias, se devuelve la primera de la tabla
  Dado una tarea REPONER ASIGNADA de ST-07 con 11 vehículos presentes y 2 vehículos de ST-01, uno de ellos RESERVADO
  Cuando u4 la completa con esos 2 vehículos
  Entonces responde 409 con { code: "VEHICULO_NO_DISPONIBLE" }

Escenario: CA9 (CR2.W8, CR2.W9) Completar un RETIRAR hacia una estación llena se rechaza
  Dado una tarea RETIRAR ASIGNADA a u4 de ST-02, 1 vehículo DISPONIBLE en ST-02 y ST-07 con 12 vehículos de 12 de capacidad
  Cuando u4 la completa con { destinoId: "ST-07", vehiculoIds: [ese vehículo] }
  Entonces responde 409 con { code: "ESTACION_LLENA" } y la tarea sigue ASIGNADA
```

**Reglas de la épica que cubre:** CR2 W8 (REPONER, RETIRAR), CR2 W9 (VEHICULOS_INSUFICIENTES, VEHICULO_NO_DISPONIBLE, ESTACION_LLENA)

**Estimación:** M

---

## [US-29] Completar una tarea de recogida o recarga

Parte de la épica CR2 · fichero: docs/epicas/CR2.md · Aplica CR1 C7.

**Historia.** Como **OPERARIO** quiero **completar una tarea RECOGER o RECARGAR** para **devolver vehículos a servicio**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR2.W8) Completar RECOGER aplica CR1 C7
  Dado una tarea RECOGER ASIGNADA a u4 de un patinete FUERA_DE_ESTACION y ST-02 con docks libres
  Cuando u4 completa la tarea con { estacionId: "ST-02" }
  Entonces la tarea pasa a HECHA y el patinete queda DISPONIBLE en ST-02

Escenario: CA2 (CR2.W8) Completar RECOGER en estación llena se rechaza
  Dado una tarea RECOGER ASIGNADA a u4 y ST-07 con 12 vehículos de 12 de capacidad
  Cuando u4 completa la tarea con { estacionId: "ST-07" }
  Entonces responde 409 con { code: "ESTACION_LLENA" } y la tarea sigue ASIGNADA

Escenario: CA3 (CR2.W8) Completar RECARGAR pone la batería al 100 %
  Dado una tarea RECARGAR ASIGNADA a u4 de P-018 con batería 19 %
  Cuando u4 completa la tarea
  Entonces la tarea pasa a HECHA y P-018 tiene batería 100 %
```

**Reglas de la épica que cubre:** CR2 W8 (RECOGER, RECARGAR)

**Estimación:** S

---

Modifica: US-22

## [US-22] Consultar el panel de flota

Parte de la épica CR2 · fichero: docs/epicas/CR2.md · Amplía el panel de E4 (US-22 de `docs/historias/E4.md`, aún en borrador).

**Historia.** Como **GESTOR** quiero **ver en el panel los KPI Tareas abiertas y Tiempo medio de resolución** para **medir la carga y la eficacia del rebalanceo**.

**Criterios de aceptación** (se añaden a los CA1–CA8 de US-22 en E4 —con las correcciones del PR #47—, que se mantienen)
```gherkin
Escenario: CA9 (CR2.W11) Tareas abiertas cuenta PENDIENTE y ASIGNADA
  Dado 2 tareas PENDIENTE, 1 ASIGNADA, 1 HECHA y 1 CANCELADA
  Cuando u5 consulta GET /panel
  Entonces "Tareas abiertas" vale 3

Escenario: CA10 (CR2.W11) Tiempo medio de resolución en minutos de las HECHA de los últimos 7 días
  Dado el reloj en martes 1-dic-2026, 09:00 y dos tareas HECHA hace 2 días que tardaron 30 y 45 minutos
  Cuando u5 consulta GET /panel
  Entonces "Tiempo medio de resolución" vale 38 minutos (37,5 redondeado hacia arriba)

Escenario: CA11 (CR2.W11) Una tarea HECHA hace más de 7 días no cuenta
  Dado el reloj en martes 1-dic-2026, 09:00, una tarea HECHA el 23-nov-2026 de 100 minutos y otra HECHA hace 2 días de 30 minutos
  Cuando u5 consulta GET /panel
  Entonces "Tiempo medio de resolución" vale 30 minutos
```

**Reglas de la épica que cubre:** CR2 W11

**Estimación:** S

---

## Cobertura

| Regla | Historia | Criterios |
|---|---|---|
| CR2 W1 | US-23 | CA1–CA5 |
| CR2 W2 | US-24 | CA1–CA5 |
| CR2 W3 | US-24 | CA6–CA9 |
| CR2 W4 | US-25 | CA1–CA6 |
| CR2 W5 | US-23, US-25 | US-23 CA6–CA8; US-25 CA7–CA8 |
| CR2 W6 | US-24, US-25, US-26 | US-24 CA1, CA2, CA6, CA7; US-25 CA1, CA2; US-26 CA1–CA2 |
| CR2 W7 | US-27 | CA1–CA5 |
| CR2 W8 | US-28, US-29 | US-28 CA1–CA2, CA5–CA6, CA8; US-29 CA1–CA3 |
| CR2 W9 | US-28 | CA1, CA3, CA4, CA5, CA7, CA9 |
| CR2 W10 | US-23 | CA9–CA11 |
| CR2 W11 | US-22 (modifica) | CA9–CA11 |

| Ejemplo | Historia | Criterios |
|---|---|---|
| 1. ST-07 REPONER (MEDIA 4 / ALTA 6) | US-24 | CA1, CA2 |
| 2. ST-02 RETIRAR | US-24 | CA6 |
| 3. Doble ejecución | US-23 | CA6 |
| 4. P-018 RECARGAR, P-017 no | US-25 | CA2, CA3 |
| 5. u4 completa REPONER con 4 bicis de ST-01 | US-28 | CA1 |
| 6. ST-07 con 11, completar con 2 | US-28 | CA3 |
| 7. CUPO_OPERARIO y ROL_NO_AUTORIZADO | US-27 | CA3, CA4 |
| 8. Cancelación al superar el 25 % | US-23 | CA9 |

## Notas para la revisión

- W1 «entre 07:00 y 22:00»: no hay criterio en 22:00:00 exacto. Se prueban 06:59 (rechazado), 07:00 (admitido) y 22:01 (rechazado). Confirmar si 22:00 es admisible y qué responde el proceso fuera de horario.
- W9 no distingue el código de «vehículos fuera de la estación de origen»: se ha usado `VEHICULO_NO_DISPONIBLE` (US-28 CA7). Confirmar.
- W11 amplía el panel existente: se reutiliza US-22 (E4, aún PENDIENTE) con la línea `Modifica: US-22`. **Dependencia:** `publicar` no podrá publicar esta historia hasta que E4 esté publicada, porque el issue de US-22 no existe todavía.
- Numeración de US-22: los criterios nuevos son CA9–CA11 porque continúan tras los CA1–CA8 del borrador de E4 corregido en el PR #47. Si ese PR no se fusiona (E4 se queda con CA1–CA6), hay que renumerar a CA7–CA9.
- W11 «Tiempo medio de resolución … en minutos»: la épica no dice cómo redondear una media. US-22 CA10 asume redondeo hacia arriba (37,5 → 38) por la regla general de minutos del proyecto. Confirmar.
- La épica no define quién puede consultar la cola (US-26) ni el endpoint del proceso; no se han inventado errores.
