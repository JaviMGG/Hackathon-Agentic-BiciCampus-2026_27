ESTADO: PENDIENTE

# Historias de CR1 · Zonas y devolución libre

Nota de numeración: las historias existentes US-1 a US-8 (E1 y E2) se tratan como ya publicadas. Las nuevas empiezan en US-9. Las que modifican una existente reutilizan su `US-n`, empiezan con `Modifica: US-n` y solo listan los criterios **añadidos** (su `CAk` es correlativo dentro del bloque de modificación).

Los códigos `DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA` y `DEVOLUCION_LIBRE_BLOQUEADA` no están en la tabla de la ADR-004: su HTTP está «pendiente ADR-004».

---

## [US-9] Crear una zona

Parte de la épica CR1 · fichero: docs/epicas/CR1.md

**Historia.** Como **GESTOR** quiero **crear zonas de devolución libre o prohibida** para **delimitar dónde se pueden dejar los patinetes fuera de estación**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR1.C1) El GESTOR crea una zona
  Dado u5 (GESTOR)
  Cuando u5 crea una zona con nombre "Zona de prueba" y tipo LIBRE
  Entonces la zona queda creada con un id propio, el nombre "Zona de prueba" y tipo LIBRE

Escenario: CA2 (CR1.C1) El GESTOR puede crear una zona PROHIBIDA
  Dado u5 (GESTOR)
  Cuando u5 crea una zona con nombre "Zona peatonal de prueba" y tipo PROHIBIDA
  Entonces la zona queda creada con tipo PROHIBIDA

Escenario: CA3 (CR1.C1) Un USUARIO no puede crear zonas
  Dado u1 (USUARIO)
  Cuando u1 crea una zona con nombre "Zona de prueba" y tipo LIBRE
  Entonces responde 409 con { code: "ROL_NO_AUTORIZADO" } y no se crea ninguna zona

Escenario: CA4 (CR1.C1) Un OPERARIO no puede crear zonas
  Dado u4 (OPERARIO)
  Cuando u4 crea una zona con nombre "Zona de prueba" y tipo LIBRE
  Entonces responde 409 con { code: "ROL_NO_AUTORIZADO" } y no se crea ninguna zona

Escenario: CA5 (CR1.C1) El seed siembra las tres zonas
  Dado la base de datos recién sembrada con npm run seed
  Cuando se consultan las zonas
  Entonces existen exactamente Z-01 "Explanada del Ágora" (LIBRE), Z-02 "Paseo peatonal del Rectorado" (PROHIBIDA) y Z-03 "Aparcamiento ETSID" (LIBRE)
```

**Reglas de la épica que cubre:** CR1 C1 (ROL_NO_AUTORIZADO)

**Estimación:** S

---

## [US-10] Devolver un patinete en una zona libre

Parte de la épica CR1 · fichero: docs/epicas/CR1.md

**Historia.** Como **USUARIO** quiero **devolver mi patinete en una zona autorizada indicando `{ zonaId }`** para **terminar el préstamo cuando la estación más cercana está llena**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR1.C2, CR1.C4, CR1.C5, CR1.Ejemplo "Z-01") Devolución libre de un patinete en zona LIBRE
  Dado el reloj en martes 1-dic-2026, 09:50 y u1 con P-017 (batería 20 %) EN_USO desde las 09:40
  Cuando u1 devuelve el préstamo con { zonaId: "Z-01" }
  Entonces responde 200 con minutos = 10, importe 300 céntimos (200 de tarifa + 100 de recargo) y recargoCent = 100; el préstamo queda FINALIZADO; P-017 queda FUERA_DE_ESTACION con zonaId Z-01, con batería 17 % y sin estacionId

Escenario: CA2 (CR1.C2) Otra zona LIBRE también se acepta
  Dado el reloj en martes 1-dic-2026, 09:50 y u1 con P-017 EN_USO desde las 09:40
  Cuando u1 devuelve el préstamo con { zonaId: "Z-03" }
  Entonces responde 200 y P-017 queda FUERA_DE_ESTACION con zonaId Z-03

Escenario: CA3 (CR1.C2, CR1.Ejemplo "Bici en zona") Una bici no puede devolverse en zona
  Dado el reloj en martes 1-dic-2026, 09:50 y u1 con B-001 EN_USO
  Cuando u1 devuelve el préstamo con { zonaId: "Z-01" }
  Entonces responde con { code: "DEVOLUCION_LIBRE_NO_PERMITIDA" } (HTTP pendiente ADR-004), el préstamo sigue EN_CURSO y B-001 sigue EN_USO

Escenario: CA4 (CR1.C3, CR1.Ejemplo "Z-02") Devolver en zona PROHIBIDA se rechaza y el préstamo sigue en curso
  Dado el reloj en martes 1-dic-2026, 09:50 y u1 con P-017 EN_USO desde las 09:40
  Cuando u1 devuelve el préstamo con { zonaId: "Z-02" }
  Entonces responde con { code: "ZONA_PROHIBIDA" } (HTTP pendiente ADR-004), el préstamo sigue EN_CURSO y P-017 sigue EN_USO

Escenario: CA5 (CR1.C3) Tras el rechazo en zona PROHIBIDA se puede devolver en zona LIBRE
  Dado el reloj en martes 1-dic-2026, 09:50, u1 con P-017 EN_USO y un intento previo rechazado en Z-02
  Cuando u1 devuelve el préstamo con { zonaId: "Z-01" }
  Entonces responde 200 y el préstamo queda FINALIZADO

Escenario: CA6 (CR1.C6) La tercera devolución libre en 7 días se acepta (valor límite)
  Dado el reloj en martes 1-dic-2026, 09:50 y u2 con 2 devoluciones libres en los últimos 7 días y un patinete EN_USO
  Cuando u2 devuelve el préstamo con { zonaId: "Z-03" }
  Entonces responde 200 y el patinete queda FUERA_DE_ESTACION en Z-03

Escenario: CA7 (CR1.C6, CR1.Ejemplo "Cuarta") La cuarta devolución libre en 7 días se rechaza
  Dado el reloj en martes 1-dic-2026, 09:50 y u2 con 3 devoluciones libres en los últimos 7 días y un patinete EN_USO
  Cuando u2 devuelve el préstamo con { zonaId: "Z-03" }
  Entonces responde con { code: "DEVOLUCION_LIBRE_BLOQUEADA" } (HTTP pendiente ADR-004) y el préstamo sigue EN_CURSO

Escenario: CA8 (CR1.C6) Las devoluciones libres de hace más de 7 días no cuentan
  Dado el reloj en martes 1-dic-2026, 09:50 y u2 con 3 devoluciones libres hechas hace 8 días y un patinete EN_USO
  Cuando u2 devuelve el préstamo con { zonaId: "Z-03" }
  Entonces responde 200

Escenario: CA9 (CR1.C6) Devolver en estación no cuenta para el máximo de devoluciones libres
  Dado el reloj en martes 1-dic-2026, 09:50 y u2 con 3 devoluciones libres en los últimos 7 días y un patinete EN_USO
  Cuando u2 devuelve el préstamo con { estacionId: "ST-05" }
  Entonces responde 200 y el patinete queda DISPONIBLE en ST-05

Escenario: CA10 (CR1.Orden) Si fallan NO_ES_TITULAR y DEVOLUCION_LIBRE_NO_PERMITIDA, se devuelve la primera
  Dado el préstamo de u1 en curso con B-001
  Cuando u2 devuelve ese préstamo con { zonaId: "Z-01" }
  Entonces responde 409 con { code: "NO_ES_TITULAR" }

Escenario: CA11 (CR1.Orden) Si fallan DEVOLUCION_LIBRE_NO_PERMITIDA y ZONA_PROHIBIDA, se devuelve la primera
  Dado el préstamo de u1 en curso con B-001
  Cuando u1 devuelve ese préstamo con { zonaId: "Z-02" }
  Entonces responde con { code: "DEVOLUCION_LIBRE_NO_PERMITIDA" } (HTTP pendiente ADR-004)

Escenario: CA12 (CR1.Orden) Si fallan ZONA_PROHIBIDA y DEVOLUCION_LIBRE_BLOQUEADA, se devuelve la primera
  Dado u2 con 3 devoluciones libres en los últimos 7 días y un patinete EN_USO
  Cuando u2 devuelve el préstamo con { zonaId: "Z-02" }
  Entonces responde con { code: "ZONA_PROHIBIDA" } (HTTP pendiente ADR-004)

Escenario: CA13 (CR1.Orden) Si fallan DEVOLUCION_LIBRE_NO_PERMITIDA y DEVOLUCION_LIBRE_BLOQUEADA, se devuelve la primera
  Dado u2 con 3 devoluciones libres en los últimos 7 días y una bici EN_USO
  Cuando u2 devuelve el préstamo con { zonaId: "Z-03" }
  Entonces responde con { code: "DEVOLUCION_LIBRE_NO_PERMITIDA" } (HTTP pendiente ADR-004)
```

**Reglas de la épica que cubre:** CR1 C2 (DEVOLUCION_LIBRE_NO_PERMITIDA), CR1 C3 (ZONA_PROHIBIDA), CR1 C4 (estado FUERA_DE_ESTACION), CR1 C5 (recargo de 1,00 €), CR1 C6 (DEVOLUCION_LIBRE_BLOQUEADA), orden de validación al devolver

**Estimación:** M

---

## [US-11] Devolver en zona libre con bono, tope diario o exceso

Parte de la épica CR1 · fichero: docs/epicas/CR1.md

**Historia.** Como **USUARIO** quiero **que el recargo de la devolución libre se cobre aparte de bono y tope diario** para **conocer el importe exacto que pagaré al devolver fuera de estación**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR1.C5, CR1.Ejemplo "Bono") El recargo no se descuenta con el bono
  Dado el reloj en martes 1-dic-2026 y u2 (BONO_PLUS vigente) con un patinete EN_USO desde hace 10 minutos
  Cuando u2 devuelve el préstamo con { zonaId: "Z-03" }
  Entonces responde 200 con importe 200 céntimos (100 de tarifa con el 50 % de descuento + 100 de recargo) y recargoCent = 100

Escenario: CA2 (CR1.C5) Con el tope diario ya alcanzado solo se cobra el recargo
  Dado el reloj en martes 1-dic-2026 y u1 que ya ha pagado 600 céntimos en tarifas hoy, con un patinete EN_USO desde hace 10 minutos
  Cuando u1 devuelve el préstamo con { zonaId: "Z-01" }
  Entonces responde 200 con importe 100 céntimos (0 de tarifa por el tope + 100 de recargo)

Escenario: CA3 (CR1.C5) El tope limita la tarifa pero no el recargo
  Dado el reloj en martes 1-dic-2026 y u1 que ya ha pagado 500 céntimos en tarifas hoy, con un patinete EN_USO desde hace 10 minutos
  Cuando u1 devuelve el préstamo con { zonaId: "Z-01" }
  Entonces responde 200 con importe 200 céntimos (100 de tarifa hasta el tope + 100 de recargo)

Escenario: CA4 (CR1.C5) El recargo no cuenta para el tope diario
  Dado el reloj en martes 1-dic-2026 y u1 sin pagos hoy, con un patinete EN_USO desde hace 10 minutos
  Cuando u1 devuelve el préstamo con { zonaId: "Z-01" }
  Entonces el importe es 300 céntimos y lo acumulado para el tope diario de u1 es 200 céntimos

Escenario: CA5 (CR1.C5) El recargo de la devolución libre se suma al recargo por exceso
  Dado el reloj en martes 1-dic-2026, 13:30 y u1 con P-017 EN_USO desde las 09:10 (4 h 20 min)
  Cuando u1 devuelve el préstamo con { zonaId: "Z-01" }
  Entonces responde 200 con excedido = true y recargoCent = 600 (500 por exceso + 100 por devolución libre)
```

**Reglas de la épica que cubre:** CR1 C5 (recargo, bono, tope diario; E3 R3 y R4)

**Estimación:** M

---

## [US-12] Recoger un vehículo

Parte de la épica CR1 · fichero: docs/epicas/CR1.md

**Historia.** Como **OPERARIO** quiero **recoger un vehículo y llevarlo a una estación** para **devolverlo a la flota disponible**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR1.C7, CR1.Ejemplo "Recoger") El OPERARIO recoge un patinete hacia ST-02
  Dado el reloj en martes 1-dic-2026, 09:50 y P-017 FUERA_DE_ESTACION en Z-01 con batería 17 %
  Cuando u4 recoge P-017 con { estacionId: "ST-02" }
  Entonces responde con éxito y P-017 queda DISPONIBLE en ST-02, sin zonaId

Escenario: CA2 (CR1.C7, E2.R5) El patinete recogido con 17 % sigue sin ser reservable
  Dado P-017 DISPONIBLE en ST-02 con batería 17 % tras ser recogido por u4
  Cuando u1 reserva P-017
  Entonces responde 409 con { code: "BATERIA_INSUFICIENTE" }

Escenario: CA3 (CR1.C7) Un USUARIO no puede recoger vehículos
  Dado P-017 FUERA_DE_ESTACION en Z-01
  Cuando u1 recoge P-017 con { estacionId: "ST-02" }
  Entonces responde 409 con { code: "ROL_NO_AUTORIZADO" } y P-017 sigue FUERA_DE_ESTACION

Escenario: CA4 (CR1.C7) El GESTOR no puede recoger vehículos
  Dado P-017 FUERA_DE_ESTACION en Z-01
  Cuando u5 recoge P-017 con { estacionId: "ST-02" }
  Entonces responde 409 con { code: "ROL_NO_AUTORIZADO" }

Escenario: CA5 (CR1.C7, E2.R8) Recoger hacia una estación inactiva se rechaza
  Dado P-017 FUERA_DE_ESTACION en Z-01 y la estación ST-09 inactiva
  Cuando u4 recoge P-017 con { estacionId: "ST-09" }
  Entonces responde 409 con { code: "ESTACION_NO_OPERATIVA" }

Escenario: CA6 (CR1.C7, E2.R8) Recoger hacia una estación inexistente se rechaza
  Dado P-017 FUERA_DE_ESTACION en Z-01
  Cuando u4 recoge P-017 con una estación que no existe
  Entonces responde 409 con { code: "ESTACION_NO_OPERATIVA" }

Escenario: CA7 (CR1.C7, E2.R9) Recoger hacia una estación llena se rechaza
  Dado P-017 FUERA_DE_ESTACION en Z-01 y la estación ST-07 con 12 vehículos de 12 de capacidad
  Cuando u4 recoge P-017 con { estacionId: "ST-07" }
  Entonces responde 409 con { code: "ESTACION_LLENA" }

Escenario: CA8 (CR1.C7, E2.R9) Recoger hacia una estación con un dock libre se acepta (valor límite)
  Dado P-017 FUERA_DE_ESTACION en Z-01 y la estación ST-07 con 11 vehículos de 12 de capacidad
  Cuando u4 recoge P-017 con { estacionId: "ST-07" }
  Entonces responde con éxito y P-017 queda DISPONIBLE en ST-07

Escenario: CA9 (CR1.C7) Si fallan el rol y la estación, se devuelve ROL_NO_AUTORIZADO (primero de la lista de la regla)
  Dado P-017 FUERA_DE_ESTACION en Z-01 y la estación ST-07 llena
  Cuando u1 recoge P-017 con { estacionId: "ST-07" }
  Entonces responde 409 con { code: "ROL_NO_AUTORIZADO" }
```

**Reglas de la épica que cubre:** CR1 C7 (ROL_NO_AUTORIZADO, ESTACION_LLENA; E2 R8 y R9 sobre la estación)

**Estimación:** M

---

## [US-7] Devolver un vehículo

Modifica: US-7

Parte de la épica CR1 · fichero: docs/epicas/CR1.md

**Historia.** Como **USUARIO** quiero **devolver el vehículo en una estación (`{ estacionId }`) o, si es patinete, en una zona (`{ zonaId }`, ver US-10)** para **dar por terminado el préstamo**.

**Criterios de aceptación (añadidos)**
```gherkin
Escenario: CA1 (CR1.C2) Las bicis siguen devolviéndose en estación
  Dado el reloj en martes 1-dic-2026, 09:50 y el préstamo de u1 con B-001 iniciado a las 09:10
  Cuando u1 devuelve el préstamo con { estacionId: "ST-05" }
  Entonces responde 200, B-001 queda DISPONIBLE en ST-05 y recargoCent = 0

Escenario: CA2 (CR1.C2, CR1.C5) Un patinete devuelto en estación no paga recargo de devolución libre
  Dado el reloj en martes 1-dic-2026, 09:50 y u1 con P-017 EN_USO desde las 09:40
  Cuando u1 devuelve el préstamo con { estacionId: "ST-05" }
  Entonces responde 200, P-017 queda DISPONIBLE en ST-05 (no FUERA_DE_ESTACION) y recargoCent = 0
```

**Reglas de la épica que cubre:** CR1 C2 (E2 R8–R9), CR1 C5

**Estimación:** S

---

## [US-1] Consultar estaciones con su disponibilidad

Modifica: US-1

Parte de la épica CR1 · fichero: docs/epicas/CR1.md

**Historia.** Como **USUARIO** quiero **ver la disponibilidad de las estaciones sin contar los patinetes dejados en zonas** para **no creer que hay vehículos o huecos que no existen**.

**Criterios de aceptación (añadidos)**
```gherkin
Escenario: CA1 (CR1.C4) Un vehículo FUERA_DE_ESTACION no ocupa dock ni cuenta como disponible
  Dado P-017 FUERA_DE_ESTACION en Z-01 y el resto del estado semilla de E1
  Cuando se consulta GET /estaciones
  Entonces ST-06 tiene 10 bicis disponibles, 2 patinetes disponibles (P-015 y P-016) y 4 docksLibres (16 − 12)
```

**Reglas de la épica que cubre:** CR1 C4 (E1 R2–R3)

**Estimación:** S

---

## [US-3] Buscar vehículos con filtros combinables

Modifica: US-3

Parte de la épica CR1 · fichero: docs/epicas/CR1.md

**Historia.** Como **USUARIO** quiero **ver los vehículos FUERA_DE_ESTACION con su zona y filtrarlos por estado** para **localizar los patinetes dejados en zonas**.

**Criterios de aceptación (añadidos)**
```gherkin
Escenario: CA1 (CR1.C8) El catálogo muestra un vehículo FUERA_DE_ESTACION con su zona
  Dado P-017 FUERA_DE_ESTACION en Z-01
  Cuando se consulta GET /vehiculos?tipo=PATINETE
  Entonces P-017 aparece con estado FUERA_DE_ESTACION y zona Z-01

Escenario: CA2 (CR1.C8) El filtro estado devuelve solo los FUERA_DE_ESTACION
  Dado P-017 FUERA_DE_ESTACION en Z-01 y el resto del estado semilla
  Cuando se consulta GET /vehiculos?estado=FUERA_DE_ESTACION
  Entonces devuelve únicamente P-017

Escenario: CA3 (CR1.C8, E1.R5) El filtro estado se combina con Y con tipo
  Dado P-017 FUERA_DE_ESTACION en Z-01
  Cuando se consulta GET /vehiculos?estado=FUERA_DE_ESTACION&tipo=BICI
  Entonces devuelve una lista vacía

Escenario: CA4 (CR1.C4, CR1.C8) soloDisponibles excluye los FUERA_DE_ESTACION
  Dado P-017 FUERA_DE_ESTACION en Z-01
  Cuando se consulta GET /vehiculos?tipo=PATINETE&soloDisponibles=true
  Entonces la respuesta no incluye P-017
```

**Reglas de la épica que cubre:** CR1 C8 (E1 R5), CR1 C4 (E1 R3)

**Estimación:** S

---

## [US-4] Reservar un vehículo

Modifica: US-4

Parte de la épica CR1 · fichero: docs/epicas/CR1.md

**Historia.** Como **USUARIO** quiero **reservar un vehículo** para **asegurarme de que lo tengo durante 10 minutos**.

**Criterios de aceptación (añadidos)**
```gherkin
Escenario: CA1 (CR1.C4, E2.R2, E2.R5) No se puede reservar un vehículo FUERA_DE_ESTACION
  Dado el reloj en martes 1-dic-2026, 10:00 y P-017 FUERA_DE_ESTACION en Z-01 con batería 17 %
  Cuando u1 reserva P-017
  Entonces responde 409 con { code: "VEHICULO_NO_DISPONIBLE" } (R2 va antes que R5)
```

**Reglas de la épica que cubre:** CR1 C4 (VEHICULO_NO_DISPONIBLE; E2 R2)

**Estimación:** S

---

## [US-6] Desbloquear un vehículo disponible sin reserva

Modifica: US-6

Parte de la épica CR1 · fichero: docs/epicas/CR1.md

**Historia.** Como **USUARIO** quiero **desbloquear un vehículo disponible sin reserva** para **empezar el préstamo de inmediato**.

**Criterios de aceptación (añadidos)**
```gherkin
Escenario: CA1 (CR1.C4, E2.R2) No se puede desbloquear un vehículo FUERA_DE_ESTACION
  Dado el reloj en martes 1-dic-2026, 10:00 y P-017 FUERA_DE_ESTACION en Z-01
  Cuando u1 desbloquea P-017
  Entonces responde 409 con { code: "VEHICULO_NO_DISPONIBLE" } y P-017 sigue FUERA_DE_ESTACION
```

**Reglas de la épica que cubre:** CR1 C4 (VEHICULO_NO_DISPONIBLE; E2 R2)

**Estimación:** S

---

## Cobertura

| Regla | Historia | Criterios |
|---|---|---|
| CR1 C1 | US-9 | CA1, CA2, CA3, CA4, CA5 |
| CR1 C2 | US-10, US-7 (mod.) | US-10 CA1, CA2, CA3, CA10, CA11, CA13; US-7 CA1, CA2 |
| CR1 C3 | US-10 | CA4, CA5, CA11, CA12 |
| CR1 C4 | US-10, US-1 (mod.), US-3 (mod.), US-4 (mod.), US-6 (mod.) | US-10 CA1, CA2; US-1 CA1; US-3 CA4; US-4 CA1; US-6 CA1 |
| CR1 C5 | US-10, US-11, US-7 (mod.) | US-10 CA1; US-11 CA1 a CA5; US-7 CA2 |
| CR1 C6 | US-10 | CA6, CA7, CA8, CA9, CA12, CA13 |
| CR1 C7 | US-12 | CA1 a CA9 |
| CR1 C8 | US-3 (mod.) | CA1, CA2, CA3, CA4 |
| CR1 Orden de validación | US-10 | CA10, CA11, CA12, CA13 |

| Ejemplo de la épica | Historia | Criterio |
|---|---|---|
| u1 devuelve P-017 en Z-01: 3,00 €, batería 17 % | US-10 | CA1 |
| u1 intenta devolver en Z-02: ZONA_PROHIBIDA | US-10 | CA4 |
| B-001 en Z-01: DEVOLUCION_LIBRE_NO_PERMITIDA | US-10 | CA3 |
| u4 recoge P-017 hacia ST-02 (DISPONIBLE, no reservable) | US-12 | CA1, CA2 |
| u2 cuarta devolución libre: DEVOLUCION_LIBRE_BLOQUEADA | US-10 | CA7 |
| u2 BONO_PLUS en Z-03 tras 10 min: 2,00 € | US-11 | CA1 |

## Notas para la revisión (no son criterios)

- Los tres códigos nuevos (`DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA`, `DEVOLUCION_LIBRE_BLOQUEADA`) necesitan fila en la ADR-004 (409 o 422).
- La épica no fija el estado HTTP de éxito de crear zona ni de recoger; los criterios dicen «con éxito».
- La épica no dice si la ventana de 7 días es inclusiva en el límite exacto (7 d 00 h 00 min); US-10 CA8 usa 8 días, claramente fuera.
- No se especifica el comportamiento con una `zonaId` inexistente, con `estacionId` y `zonaId` a la vez ni al recoger un vehículo que no esté `FUERA_DE_ESTACION`: no se han inventado criterios.
- El orden de validación de recoger (rol antes que estación) se deduce del orden en que la regla C7 lista los códigos.
- US-5 (desbloquear con reserva) no se modifica: un vehículo `FUERA_DE_ESTACION` no puede estar reservado.
- Todas las reglas y ejemplos tienen cobertura; ninguna fila SIN CUBRIR.
