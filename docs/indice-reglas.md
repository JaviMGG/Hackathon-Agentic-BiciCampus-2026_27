<!-- Generado por `npm run indices`. No editar a mano. -->

# Índice de reglas

| Épica | Regla | Código | Historia | Spec | Test | Commit |
|---|---|---|---|---|---|---|
| E1 | R1 | — | US-1, US-2, US-3 | openspec/changes/us-1-consultar-estaciones/specs/estaciones-disponibilidad/spec.md, openspec/changes/us-2-no-encontrado/specs/ficha-estacion/spec.md, openspec/changes/us-2-ver-ficha-estacion/specs/ficha-estacion/spec.md, openspec/changes/us-3-buscar-vehiculos/specs/busqueda-vehiculos/spec.md | apps/api/src/http/estaciones-ficha.test.ts, apps/api/src/http/estaciones.test.ts, apps/api/src/http/vehiculos.test.ts | 98de6f3, 6a2bf35, 6e86899 |
| E1 | R2 | — | US-1, US-2 | openspec/changes/us-1-consultar-estaciones/specs/estaciones-disponibilidad/spec.md, openspec/changes/us-2-ver-ficha-estacion/specs/ficha-estacion/spec.md | apps/api/src/http/estaciones-ficha.test.ts, apps/api/src/http/estaciones.test.ts | 98de6f3, 6a2bf35 |
| E1 | R3 | — | US-1, US-2 | openspec/changes/us-1-consultar-estaciones/specs/estaciones-disponibilidad/spec.md, openspec/changes/us-2-ver-ficha-estacion/specs/ficha-estacion/spec.md | apps/api/src/http/estaciones-ficha.test.ts, apps/api/src/http/estaciones.test.ts | 98de6f3, 6a2bf35 |
| E1 | R4 | — | US-1 | openspec/changes/us-1-consultar-estaciones/specs/estaciones-disponibilidad/spec.md | apps/api/src/http/estaciones.test.ts | 98de6f3 |
| E1 | R5 | — | US-3 | openspec/changes/us-3-buscar-vehiculos/specs/busqueda-vehiculos/spec.md | apps/api/src/http/vehiculos.test.ts | 6e86899 |
| E1 | R6 | — | US-2, US-25, US-3 | openspec/changes/us-2-ver-ficha-estacion/specs/ficha-estacion/spec.md, openspec/changes/us-3-buscar-vehiculos/specs/busqueda-vehiculos/spec.md | apps/api/src/http/estaciones-ficha.test.ts, apps/api/src/http/vehiculos.test.ts | 6a2bf35, 6e86899 |
| E1 | R7 | — | US-1, US-2, US-3 | openspec/changes/us-1-consultar-estaciones/specs/estaciones-disponibilidad/spec.md, openspec/changes/us-2-ver-ficha-estacion/specs/ficha-estacion/spec.md, openspec/changes/us-3-buscar-vehiculos/specs/busqueda-vehiculos/spec.md | apps/api/src/http/estaciones-ficha.test.ts, apps/api/src/http/estaciones.test.ts, apps/api/src/http/vehiculos.test.ts | 98de6f3, 6a2bf35, 6e86899 |
| E2 | R1 | `FUERA_DE_SERVICIO` | US-4, US-5, US-6 | — | — | — |
| E2 | R2 | `VEHICULO_NO_DISPONIBLE` | US-18, US-4, US-5, US-6 | — | — | — |
| E2 | R3 | `USUARIO_BLOQUEADO` | US-16, US-4, US-5, US-6 | — | — | — |
| E2 | R4 | `PRESTAMO_ACTIVO` | US-4, US-5, US-6 | — | — | — |
| E2 | R5 | `BATERIA_INSUFICIENTE` | US-11, US-4, US-5, US-6 | — | — | — |
| E2 | R6 | `RESERVA_CADUCADA` | US-4, US-5, US-8 | — | apps/api/src/domain/reserva.test.ts | — |
| E2 | R7 | `NO_ES_TITULAR` | US-7 | — | — | — |
| E2 | R8 | `ESTACION_NO_OPERATIVA` | US-11, US-7 | — | — | — |
| E2 | R9 | `ESTACION_LLENA` | US-11, US-28, US-7 | — | — | — |
| E2 | R10 | — | US-7 | — | — | — |
| E2 | R11 | — | US-7 | — | — | — |
| E2 | R12 | — | US-7, US-8 | — | — | — |
| E3 | R1 | — | US-12 | openspec/changes/us-12-cobrar-el-importe-al-devolver/specs/importe-viaje/spec.md | apps/api/src/domain/cobro.test.ts, apps/api/src/domain/tarifas.test.ts | 7b3aaaa |
| E3 | R2 | — | US-12 | openspec/changes/us-12-cobrar-el-importe-al-devolver/specs/importe-viaje/spec.md | apps/api/src/domain/bonos.test.ts, apps/api/src/domain/cobro.test.ts, apps/api/src/domain/tarifas.test.ts | 7b3aaaa |
| E3 | R3 | — | US-12, US-9 | openspec/changes/us-12-cobrar-el-importe-al-devolver/specs/importe-viaje/spec.md | apps/api/src/domain/cobro.test.ts, apps/api/src/domain/tarifas.test.ts | 7b3aaaa |
| E3 | R4 | — | US-13, US-9 | — | apps/api/src/domain/tarifas.test.ts | — |
| E3 | R5 | — | US-16 | — | apps/api/src/domain/penalizacion.test.ts | — |
| E3 | R6 | `FECHA_NO_PERMITIDA` | US-14 | — | apps/api/src/domain/bonos.test.ts | — |
| E3 | R7 | `BONO_YA_ACTIVO` | US-14 | — | apps/api/src/domain/bonos.test.ts | — |
| E3 | R8 | `NO_ES_TITULAR` | US-14, US-15 | — | — | — |
| E3 | R9 | — | US-15 | — | — | — |
| E4 | R1 | `DESCRIPCION_INVALIDA` | US-17 | — | — | — |
| E4 | R2 | `TIPO_NO_APLICABLE` | US-17 | — | — | — |
| E4 | R3 | `INCIDENCIA_DUPLICADA` | US-17 | — | — | — |
| E4 | R4 | `LIMITE_INCIDENCIAS` | US-17 | — | — | — |
| E4 | R5 | — | US-18 | — | — | — |
| E4 | R6 | — | US-17 | — | — | — |
| E4 | R7 | — | US-18 | — | — | — |
| E4 | R8 | `ROL_NO_AUTORIZADO` | US-19, US-20 | — | — | — |
| E4 | R9 | `TRANSICION_INVALIDA` | US-20, US-21 | — | — | — |
| E4 | R10 | — | US-19 | — | — | — |
| E4 | R11 | — | US-21 | — | — | — |
