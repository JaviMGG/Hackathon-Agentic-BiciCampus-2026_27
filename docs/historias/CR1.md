ESTADO: APROBADO

# Historias del cambio de requisitos CR1 · Zonas y devolución libre

Borrador generado por el agente analista a partir de `docs/epicas/CR1.md` (ADR-008). Lo aprueba una persona (puerta 1) cambiando la línea `ESTADO`.

Estructura: las historias nuevas son US-9 a US-11 (numeración global, sin renumerar). Las marcadas con `Modifica: US-n` reutilizan el id de E1/E2 y añaden criterios; sus CA continúan la numeración existente y no sustituyen los anteriores, salvo indicación.

Códigos HTTP según ADR-004: `ROL_NO_AUTORIZADO`, `VEHICULO_NO_DISPONIBLE`, `ESTACION_LLENA`, `ESTACION_NO_OPERATIVA`, `NO_ES_TITULAR` y `BATERIA_INSUFICIENTE` son 409. Los códigos nuevos `DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA` y `DEVOLUCION_LIBRE_BLOQUEADA` no aparecen en la tabla de ADR-004: sus criterios escriben «HTTP pendiente ADR-004» hasta que un coach lo asigne.

## [US-9] Devolver un patinete en zona libre

Parte de la épica CR1 · fichero: docs/epicas/CR1.md · Variante de «Devolver un vehículo» (ADR-008: variante de la acción, no regla).

**Historia.** Como **USUARIO** quiero **devolver un patinete en una zona libre autorizada** para **dejarlo donde lo necesito sin depender de una estación con dock libre**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR1.C2, CR1.C4, CR1.Ejemplo "Libre Z-01") Devolución libre de P-017 en la Explanada del Ágora
  Dado el reloj en martes 1-dic-2026, 09:50, u1 con P-017 EN_USO desde las 09:40 y la zona Z-01 de tipo LIBRE
  Cuando u1 devuelve el préstamo con { zonaId: "Z-01" }
  Entonces responde 200 con importe 300 céntimos (200 de uso más 100 de recargo), la batería de P-017 queda en 17 %, el préstamo queda FINALIZADO y P-017 queda FUERA_DE_ESTACION en Z-01 sin ocupar dock

Escenario: CA2 (CR1.C3, CR1.Ejemplo "Prohibida Z-02") Devolver en la zona peatonal se rechaza y el préstamo sigue en curso
  Dado el reloj en martes 1-dic-2026, 09:50, u1 con P-017 EN_USO desde las 09:40 y la zona Z-02 de tipo PROHIBIDA
  Cuando u1 devuelve el préstamo con { zonaId: "Z-02" }
  Entonces responde error (HTTP pendiente ADR-004) con { code: "ZONA_PROHIBIDA" }, el préstamo sigue EN_CURSO y P-017 sigue EN_USO

Escenario: CA3 (CR1.C2, CR1.Ejemplo "Bici en libre") Una bici no puede devolverse en zona libre
  Dado el reloj en martes 1-dic-2026, 09:50 y u1 con B-001 EN_USO desde las 09:40
  Cuando u1 devuelve el préstamo con { zonaId: "Z-01" }
  Entonces responde error (HTTP pendiente ADR-004) con { code: "DEVOLUCION_LIBRE_NO_PERMITIDA" } y el préstamo sigue EN_CURSO

Escenario: CA4 (CR1.C2, CR1.C3) Si fallan la devolución libre no permitida y la zona prohibida, se devuelve la primera
  Dado el reloj en martes 1-dic-2026, 09:50 y u1 con B-001 EN_USO desde las 09:40 (una bici, en zona PROHIBIDA Z-02)
  Cuando u1 devuelve el préstamo con { zonaId: "Z-02" }
  Entonces responde error (HTTP pendiente ADR-004) con { code: "DEVOLUCION_LIBRE_NO_PERMITIDA" }

Escenario: CA5 (CR1.C2) Si el devolvedor no es el titular, falla antes que la regla de zona
  Dado el reloj en martes 1-dic-2026, 09:50 y u1 con P-017 EN_USO desde las 09:40
  Cuando u2 devuelve ese préstamo con { zonaId: "Z-02" }
  Entonces responde 409 con { code: "NO_ES_TITULAR" }

Escenario: CA6 (CR1.C5, CR1.Ejemplo "Bono") Un usuario con BONO_PLUS paga el recargo completo sobre el importe con descuento
  Dado el reloj en martes 1-dic-2026, 10:00, u2 con BONO_PLUS, sin devoluciones libres en los últimos 7 días, y un patinete EN_USO desde las 09:50 en la zona Z-03 de tipo LIBRE
  Cuando u2 devuelve el préstamo con { zonaId: "Z-03" }
  Entonces responde 200 con importe 200 céntimos (100 de uso con el 50 % del bono sobre 200, más 100 de recargo)

Escenario: CA7 (CR1.C5) El recargo de devolución libre no cuenta para el tope diario
  Dado u1 con el tope diario de E3 alcanzado (E3 R3–R4) y un patinete EN_USO
  Cuando u1 devuelve el préstamo con { zonaId: "Z-01" }
  Entonces el recargo de 100 céntimos no se suma al importe que computa para el tope diario

Escenario: CA8 (CR1.C6, CR1.Ejemplo "Cuarta") La cuarta devolución libre en 7 días se rechaza
  Dado el reloj en martes 1-dic-2026, 09:50, u2 con 3 devoluciones libres en los últimos 7 días y un patinete EN_USO
  Cuando u2 devuelve el préstamo con { zonaId: "Z-01" }
  Entonces responde error (HTTP pendiente ADR-004) con { code: "DEVOLUCION_LIBRE_BLOQUEADA" } y el préstamo sigue EN_CURSO

Escenario: CA9 (CR1.C6) La tercera devolución libre en 7 días se acepta (valor límite)
  Dado el reloj en martes 1-dic-2026, 09:50, u2 con 2 devoluciones libres en los últimos 7 días y un patinete EN_USO
  Cuando u2 devuelve el préstamo con { zonaId: "Z-01" }
  Entonces responde 200 y el préstamo queda FINALIZADO
```

**Reglas de la épica que cubre:** CR1 C2 (devolución libre solo para PATINETE), C3 (ZONA_PROHIBIDA), C4 (estado FUERA_DE_ESTACION al devolver), C5 (recargo de 1,00 €), C6 (máximo 3 en 7 días) y el orden de validación al devolver

**Estimación:** M

---

Modifica: US-1

## [US-1] Consultar estaciones con su disponibilidad

Parte de la épica E1 · fichero: docs/epicas/E1.md · Cambio: CR1

**Historia.** Como **USUARIO** quiero **ver el listado de estaciones del campus con las bicis, patinetes y docks libres** para **saber qué hay y dónde**.

**Criterios de aceptación** (se añade a CA1–CA8, que se mantienen)
```gherkin
Escenario: CA9 (CR1.C4, E1.R2, E1.R3) Un patinete FUERA_DE_ESTACION no ocupa dock ni cuenta como disponible
  Dado la semilla de E1 y que P-017 pasa a FUERA_DE_ESTACION en Z-01
  Cuando un USUARIO consulta GET /estaciones
  Entonces la estación de origen de P-017 tiene un dock libre más y un patinete disponible menos que en la semilla
```

**Reglas de la épica que cubre:** CR1 C4 (sobre E1 R2–R3)

**Estimación:** S

---

Modifica: US-3

## [US-3] Buscar vehículos con filtros combinables

Parte de la épica E1 · fichero: docs/epicas/E1.md · Cambio: CR1

**Historia.** Como **USUARIO** quiero **buscar vehículos por tipo, estación, disponibilidad y batería** para **encontrar el que me sirve**.

**Criterios de aceptación** (se añade a CA1–CA9, que se mantienen)
```gherkin
Escenario: CA10 (CR1.C8, E1.R5) El catálogo muestra un patinete FUERA_DE_ESTACION con su zona
  Dado la semilla de E1 y que P-017 está FUERA_DE_ESTACION en Z-01
  Cuando un USUARIO consulta GET /vehiculos?tipo=PATINETE&estado=FUERA_DE_ESTACION
  Entonces la respuesta contiene P-017 con su zona Z-01

Escenario: CA11 (CR1.C8, CR1.C4) Un vehículo FUERA_DE_ESTACION no aparece como disponible
  Dado la semilla de E1 y que P-017 está FUERA_DE_ESTACION en Z-01
  Cuando un USUARIO consulta GET /vehiculos?tipo=PATINETE&estado=DISPONIBLE
  Entonces la respuesta no contiene P-017
```

**Reglas de la épica que cubre:** CR1 C8 (sobre E1 R5), CR1 C4 (no cuenta como disponible)

**Estimación:** M

---

Modifica: US-4

## [US-4] Reservar un vehículo

Parte de la épica E2 · fichero: docs/epicas/E2.md · Cambio: CR1

**Historia.** Como **USUARIO** quiero **reservar un vehículo disponible durante 10 minutos** para **asegurarme de que me espera cuando llego a por él**.

**Criterios de aceptación** (se añade a CA1–CA12, que se mantienen)
```gherkin
Escenario: CA13 (CR1.C4, E2.R2) Reservar un patinete FUERA_DE_ESTACION se rechaza
  Dado el reloj en martes 1-dic-2026, 09:10 y el patinete P-002 FUERA_DE_ESTACION en Z-01 con batería 96 %
  Cuando u1 reserva P-002
  Entonces responde 409 con { code: "VEHICULO_NO_DISPONIBLE" } y P-002 no queda RESERVADO
```

**Reglas de la épica que cubre:** CR1 C4 (sobre E2 R2)

**Estimación:** M

---

Modifica: US-6

## [US-6] Desbloquear un vehículo disponible sin reserva

Parte de la épica E2 · fichero: docs/epicas/E2.md · Cambio: CR1

**Historia.** Como **USUARIO** quiero **desbloquear un vehículo disponible sin reservarlo antes** para **empezar a usarlo al momento**.

**Criterios de aceptación** (se añade a CA1–CA10, que se mantienen)
```gherkin
Escenario: CA11 (CR1.C4, E2.R2) Desbloquear un patinete FUERA_DE_ESTACION se rechaza
  Dado el reloj en martes 1-dic-2026, 09:10 y el patinete P-002 FUERA_DE_ESTACION en Z-01 con batería 96 %
  Cuando u1 desbloquea P-002
  Entonces responde 409 con { code: "VEHICULO_NO_DISPONIBLE" }
```

**Reglas de la épica que cubre:** CR1 C4 (sobre E2 R2)

**Estimación:** M

---

Modifica: US-7

## [US-7] Devolver un vehículo

Parte de la épica E2 · fichero: docs/epicas/E2.md · Cambio: CR1 (la devolución libre con `zonaId` está en US-9)

**Historia.** Como **USUARIO** quiero **devolver el vehículo en una estación con un dock libre** para **dar por terminado el préstamo**.

**Criterios de aceptación** (se añade a CA1–CA14, que se mantienen; la devolución con `zonaId` va en US-9)
```gherkin
Escenario: CA15 (CR1.C2, E2.R10) Devolver con estacionId sigue funcionando tras el cambio de contrato
  Dado el reloj en martes 1-dic-2026, 09:50 y el préstamo de u1 con B-001 iniciado a las 09:10
  Cuando u1 devuelve el préstamo con { estacionId: "ST-05" }
  Entonces responde 200 con minutos = 40 y B-001 queda DISPONIBLE en ST-05
```

**Reglas de la épica que cubre:** CR1 C2 (sobre E2 R8–R9 y E2 R10)

**Estimación:** M

---

Modifica: US-12

## [US-12] Cobrar el importe al devolver un vehículo

Parte de la épica E3 · fichero: docs/epicas/E3.md · Cambio: CR1 (recargo de la devolución libre, CR1 C5)

**Historia.** Como **USUARIO** quiero **saber cuánto me cobran al devolver, incluido el recargo de la devolución libre** para **entender el importe de mi viaje**.

**Criterios de aceptación** (se añaden a CA1–CA12, que se mantienen)
```gherkin
Escenario: CA14 (CR1.C5) Devolución libre sin bono añade 1,00 € de recargo
  Dado el reloj en martes 1-dic-2026, 09:50 y un préstamo del patinete P-017 de 10 min (2,00 €), sin bono, que se devuelve en la zona libre Z-01
  Cuando se calcula el cobro
  Entonces importeCent = 200, recargoCent = 100 y totalCent = 300

Escenario: CA15 (CR1.C5) El recargo de devolución libre no se descuenta con el bono
  Dado u2 con BONO_PLUS vigente y un préstamo de patinete de 10 min que se devuelve en la zona libre Z-03
  Cuando se calcula el cobro
  Entonces importeCent = 100 (50 % de 200), recargoCent = 100 y totalCent = 200

Escenario: CA16 (CR1.C5, E3.R3) El recargo se cobra aunque el tope diario esté alcanzado
  Dado u1 ya pagó 6,00 € hoy y un préstamo de patinete de 10 min que se devuelve en la zona libre Z-01
  Cuando se calcula el cobro
  Entonces importeCent = 0, recargoCent = 100 y totalCent = 100

Escenario: CA17 (CR1.C5, E3.R3) El recargo no cuenta para el tope diario
  Dado u1 ya pagó 5,00 € hoy y un préstamo de patinete de 10 min que se devuelve en la zona libre Z-01
  Cuando se calcula el cobro
  Entonces importeCent = 100 (lo que falta para 6,00 €), recargoCent = 100 y totalCent = 200
```

**Reglas de la épica que cubre:** CR1 C5 (sobre E3 R2 y E3 R3)

**Estimación:** S

---

## [US-10] Crear zonas de devolución libre

Parte de la épica CR1 · fichero: docs/epicas/CR1.md

**Historia.** Como **GESTOR** quiero **crear zonas libres o prohibidas** para **decidir dónde se pueden dejar los patinetes**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR1.C1) El GESTOR crea una zona de tipo LIBRE
  Dado un usuario con rol GESTOR
  Cuando crea una zona de tipo LIBRE
  Entonces la zona queda creada con su id, su nombre y tipo LIBRE

Escenario: CA2 (CR1.C1) Un USUARIO no puede crear zonas
  Dado un usuario con rol USUARIO
  Cuando intenta crear una zona
  Entonces responde 409 con { code: "ROL_NO_AUTORIZADO" } y no se crea ninguna zona

Escenario: CA3 (CR1.C1) Las tres zonas sembradas existen con su tipo
  Dado la semilla de CR1
  Cuando se consulta la base de datos de zonas
  Entonces existen Z-01 «Explanada del Ágora» LIBRE, Z-02 «Paseo peatonal del Rectorado» PROHIBIDA y Z-03 «Aparcamiento ETSID» LIBRE
```

**Reglas de la épica que cubre:** CR1 C1 (creación por GESTOR y semilla)

**Estimación:** S

---

## [US-11] Recoger un vehículo fuera de estación

Parte de la épica CR1 · fichero: docs/epicas/CR1.md · Aplica las reglas de estación de E2 R8–R9.

**Historia.** Como **OPERARIO** quiero **recoger un vehículo fuera de estación y dejarlo en una estación** para **que vuelva a estar disponible para los usuarios**.

**Criterios de aceptación**
```gherkin
Escenario: CA1 (CR1.C7, CR1.Ejemplo "Recoger P-017") El OPERARIO recoge P-017 hacia ST-02
  Dado P-017 FUERA_DE_ESTACION en Z-01 con batería 17 %, la estación ST-02 con docks libres y u4 con rol OPERARIO
  Cuando u4 recoge P-017 con POST /vehiculos/P-017/recoger y { estacionId: "ST-02" }
  Entonces la respuesta es de éxito y P-017 queda DISPONIBLE en ST-02

Escenario: CA2 (CR1.C7, E2.R5, CR1.Ejemplo "Recoger P-017") Tras recogerlo, P-017 sigue sin ser reservable por batería
  Dado P-017 recogido en ST-02 con batería 17 %
  Cuando u1 reserva P-017
  Entonces responde 409 con { code: "BATERIA_INSUFICIENTE" }

Escenario: CA3 (CR1.C7) Un USUARIO no puede recoger vehículos
  Dado P-017 FUERA_DE_ESTACION en Z-01 y un usuario con rol USUARIO
  Cuando el usuario recoge P-017 con { estacionId: "ST-02" }
  Entonces responde 409 con { code: "ROL_NO_AUTORIZADO" } y P-017 sigue FUERA_DE_ESTACION

Escenario: CA4 (CR1.C7, E2.R9) Recoger en una estación sin docks libres se rechaza
  Dado P-017 FUERA_DE_ESTACION en Z-01 y la estación ST-07 con 12 vehículos de 12 de capacidad
  Cuando u4 recoge P-017 con { estacionId: "ST-07" }
  Entonces responde 409 con { code: "ESTACION_LLENA" } y P-017 sigue FUERA_DE_ESTACION

Escenario: CA5 (CR1.C7, E2.R8) Recoger en una estación inactiva se rechaza
  Dado P-017 FUERA_DE_ESTACION en Z-01 y la estación ST-09 inactiva
  Cuando u4 recoge P-017 con { estacionId: "ST-09" }
  Entonces responde 409 con { code: "ESTACION_NO_OPERATIVA" } y P-017 sigue FUERA_DE_ESTACION

Escenario: CA11 (CR1.C7, E2.R2) Solo se recoge un vehículo FUERA_DE_ESTACION
  Dado B-001 DISPONIBLE en ST-01 y u4 con rol OPERARIO
  Cuando u4 recoge B-001 con { estacionId: "ST-02" }
  Entonces responde 409 con { code: "VEHICULO_NO_DISPONIBLE" } y B-001 sigue DISPONIBLE en ST-01
```

**Reglas de la épica que cubre:** CR1 C7 (sobre E2 R8–R9)

**Estimación:** S

---

## Cobertura

| Regla | Historia | Criterios |
|---|---|---|
| CR1 C1 | US-10 | CA1, CA2, CA3 |
| CR1 C2 | US-9, US-7 | US-9 CA1, CA3, CA4, CA5 · US-7 CA15 |
| CR1 C3 | US-9 | CA2, CA4 |
| CR1 C4 | US-9, US-1, US-3, US-4, US-6 | US-9 CA1 · US-1 CA9 · US-3 CA11 · US-4 CA13 · US-6 CA11 |
| CR1 C5 | US-9, US-12 | US-9 CA1, CA6, CA7 · US-12 CA14, CA15, CA16, CA17 |
| CR1 C6 | US-9 | CA8, CA9 |
| CR1 C7 | US-11 | CA1, CA2, CA3, CA4, CA5, CA11 |
| CR1 C8 | US-3 | CA10, CA11 |
| Orden de validación al devolver | US-9 | CA3, CA4, CA5, CA8 |

| Ejemplo de la épica | Criterio que lo cubre |
|---|---|
| 1. Devolución libre en Z-01 (3,00 €, batería 17 %) | US-9 CA1 |
| 2. Zona PROHIBIDA Z-02 (ZONA_PROHIBIDA, préstamo en curso) | US-9 CA2 |
| 3. Bici B-001 en Z-01 (DEVOLUCION_LIBRE_NO_PERMITIDA) | US-9 CA3 |
| 4. Recoger P-017 hacia ST-02 (DISPONIBLE, sigue sin ser reservable) | US-11 CA1, CA2 |
| 5. Cuarta devolución libre de u2 (DEVOLUCION_LIBRE_BLOQUEADA) | US-9 CA8 |
| 6. u2 BONO_PLUS en Z-03 (2,00 €) | US-9 CA6 |

**Pendiente de confirmar en la épica (no asumido en los criterios):**
- HTTP de `DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA` y `DEVOLUCION_LIBRE_BLOQUEADA`: no están en la tabla de ADR-004. Los criterios dicen «HTTP pendiente ADR-004».
- HTTP de éxito de `POST /vehiculos/:id/recoger` y de la creación de zonas: la épica no lo fija; US-10 CA1 y US-11 CA1 no fijan número.
- Ventana de «7 días» (C6): no está claro si es móvil desde cada devolución o por días naturales; el criterio de límite usa solo el conteo (2 y 3 devoluciones).
- Ejemplos 5 y 6 usan ambos a u2: el ejemplo 6 asume que u2 no tiene 3 devoluciones libres en los últimos 7 días (CA6 lo fija así).
- C5 (tope diario): la épica remite a E3 R3–R4, que no se ha leído para este borrador; CA7 no fija el valor del tope.
- Campos y validación de la creación de zona (nombre, tipo fuera de LIBRE/PROHIBIDA) y la ruta de su endpoint: no definidos en CR1.
- Devolver con `estacionId` y `zonaId` a la vez, o con ninguno: la épica no lo define; no hay criterio.
- Recoger un vehículo que no está FUERA_DE_ESTACION: la épica no lo define. Decidido por el equipo tras la revisión de US-11: 409 VEHICULO_NO_DISPONIBLE, el código de E2 R2 (US-11 CA11).
- Rol de `u4` como OPERARIO: se deduce del ejemplo de C7 (la épica dice «u4 recoge»); confirmar en los datos semilla de E0.
- US-5 (desbloquear una reserva propia) no se modifica: un vehículo FUERA_DE_ESTACION no puede reservarse (CA13 de US-4), así que la regla C4 ya se prueba en US-4 y US-6.
- ADR-008: el cambio de E2 R8–R9 para recoger (US-11) aplica estación, no devolución; se mantiene como historia propia por ser una acción de OPERARIO.
