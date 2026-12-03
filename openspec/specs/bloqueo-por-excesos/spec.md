# bloqueo-por-excesos Specification

## Purpose

Dos préstamos excedidos en 30 días bloquean al usuario 7 días desde el segundo exceso, para que no pueda reservar ni desbloquear.

## Requirements

### Requirement: E3.R5 Bloqueo por dos excesos en 30 días
El sistema SHALL bloquear al usuario durante 7 días, contados desde el instante (fin del préstamo) del segundo de dos préstamos `excedido` que caigan dentro de 30 días; el bloqueo termina en el instante `segundo exceso + 7 días` y, mientras dure, el desbloqueo SHALL responder 409 `USUARIO_BLOQUEADO` (E2 R3). Un único exceso, o dos separados por más de 30 días, SHALL NOT bloquear.

#### Scenario: CA1 Un único exceso no bloquea
- **GIVEN** el reloj en martes 3-nov-2026, 09:10 y u3 con un solo préstamo excedido devuelto el 2-nov a las 10:00
- **WHEN** u3 desbloquea B-001 (POST /vehiculos/B-001/desbloquear con { usuarioId: u3 })
- **THEN** responde 201 y se crea el préstamo, sin USUARIO_BLOQUEADO

#### Scenario: CA2 Dos excesos en 30 días bloquean 7 días
- **GIVEN** el reloj en miércoles 25-nov-2026, 09:10 y u3 con préstamos excedidos devueltos el 2-nov y el 20-nov a las 10:00
- **WHEN** u3 desbloquea B-001
- **THEN** responde 409 con { code: "USUARIO_BLOQUEADO" } (E2 R3)

#### Scenario: CA3 El bloqueo sigue vigente un minuto antes de los 7 días (valor límite)
- **GIVEN** el reloj en viernes 27-nov-2026, 09:59 y u3 con préstamos excedidos devueltos el 2-nov y el 20-nov a las 10:00
- **WHEN** u3 desbloquea B-001
- **THEN** responde 409 con { code: "USUARIO_BLOQUEADO" }

#### Scenario: CA4 El bloqueo ha terminado un minuto después de los 7 días (valor límite)
- **GIVEN** el reloj en viernes 27-nov-2026, 10:01 y u3 con préstamos excedidos devueltos el 2-nov y el 20-nov a las 10:00
- **WHEN** u3 desbloquea B-001
- **THEN** responde 201 y se crea el préstamo, sin USUARIO_BLOQUEADO

#### Scenario: CA5 Dos excesos separados por más de 30 días no bloquean
- **GIVEN** el reloj en sábado 21-nov-2026, 09:10 y u3 con préstamos excedidos devueltos el 1-oct y el 20-nov a las 10:00
- **WHEN** u3 desbloquea B-001
- **THEN** responde 201 y se crea el préstamo, sin USUARIO_BLOQUEADO
