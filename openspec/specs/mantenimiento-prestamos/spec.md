# mantenimiento-prestamos Specification

## Purpose

Mantiene el estado de reservas y préstamos con el paso del tiempo: libera las reservas caducadas y marca los préstamos que superan 4 h mientras siguen en curso, sin acción directa del usuario.

## Requirements

### Requirement: E2.R6 Caducidad de la reserva
El proceso de mantenimiento SHALL pasar a `CADUCADA` toda reserva `ACTIVA` cuya hora de expiración (10 minutos tras crearse) sea igual o anterior a la hora de ejecución, y devolver su vehículo a `DISPONIBLE`. SHALL no tocar las reservas `CONSUMIDA` ni las que aún no han caducado.

#### Scenario: CA1 El proceso libera una reserva caducada
- **GIVEN** el patinete P-002 RESERVADO por u1 a las 09:10 del martes 1-dic-2026
- **WHEN** se ejecuta el proceso de mantenimiento a las 09:21
- **THEN** P-002 vuelve a DISPONIBLE y la reserva queda CADUCADA

#### Scenario: CA2 Una reserva de menos de 10 minutos no se caduca
- **GIVEN** el patinete P-002 RESERVADO por u1 a las 09:10 del martes 1-dic-2026
- **WHEN** se ejecuta el proceso de mantenimiento a las 09:19
- **THEN** P-002 sigue RESERVADO y la reserva sigue ACTIVA

#### Scenario: CA5 Una reserva caduca exactamente a los 10 minutos
- **GIVEN** el patinete P-002 RESERVADO por u1 a las 09:10 del martes 1-dic-2026
- **WHEN** se ejecuta el proceso de mantenimiento a las 09:20
- **THEN** P-002 vuelve a DISPONIBLE y la reserva queda CADUCADA

#### Scenario: CA6 Una reserva ya desbloqueada no se caduca
- **GIVEN** el patinete P-002 EN_USO por u1, cuya reserva de las 09:10 del martes 1-dic-2026 está CONSUMIDA
- **WHEN** se ejecuta el proceso de mantenimiento a las 09:21
- **THEN** P-002 sigue EN_USO y la reserva sigue CONSUMIDA

### Requirement: E2.R12 Marcado de excedido en curso
El proceso de mantenimiento SHALL marcar `excedido = true` todo préstamo `EN_CURSO` cuya duración supere las 4 h, sin cambiar su estado.

#### Scenario: CA3 Marca un préstamo en curso de más de 4 h
- **GIVEN** el préstamo de u1 con B-001 en curso iniciado a las 09:10 del martes 1-dic-2026
- **WHEN** se ejecuta el proceso de mantenimiento a las 13:20
- **THEN** el préstamo sigue EN_CURSO y queda excedido = true

#### Scenario: CA4 No marca un préstamo de exactamente 4 h
- **GIVEN** el préstamo de u1 con B-001 en curso iniciado a las 09:10 del martes 1-dic-2026
- **WHEN** se ejecuta el proceso de mantenimiento a las 13:10
- **THEN** el préstamo sigue EN_CURSO y excedido = false

### Requirement: E2 Resultado de la ejecución
El proceso SHALL responder 200 con `{ reservasCaducadas, prestamosExcedidos }`, contando solo lo que ha cambiado en esa ejecución, de modo que repetirlo no repite el trabajo.

#### Scenario: CA7 La ejecución informa de lo que ha hecho
- **GIVEN** la reserva de P-002 de u1 de las 09:10 y el préstamo de u2 con B-001 en curso iniciado a las 09:10, ambos del martes 1-dic-2026
- **WHEN** se ejecuta el proceso de mantenimiento a las 13:20
- **THEN** responde 200 con { reservasCaducadas: 1, prestamosExcedidos: 1 }

#### Scenario: CA8 Ejecutar el proceso otra vez no repite el marcado
- **GIVEN** el préstamo de u1 con B-001 en curso iniciado a las 09:10 del martes 1-dic-2026 y el proceso ya ejecutado a las 13:20
- **WHEN** se ejecuta de nuevo a las 13:25
- **THEN** responde 200 con { reservasCaducadas: 0, prestamosExcedidos: 0 } y el préstamo sigue excedido = true
