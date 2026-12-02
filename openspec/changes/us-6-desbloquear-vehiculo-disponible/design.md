## Contexto

Primera historia de E2 que escribe estado: crea `Prestamo` y cambia el vehículo. Reutiliza `domain/penalizacion.ts` (`bloqueoActivo`) para R3 y el esquema de E1. Capas http → application → domain → infra (ADR-007); la hora llega como parámetro (`now: Date`).

## Decisiones

- **Endpoint**: `POST /api/vehiculos/:id/desbloquear` con cuerpo `{ usuarioId }` validado con zod. Sin autenticación real (E0). Cuerpo inválido o usuario inexistente → 422 `PETICION_INVALIDA`; vehículo inexistente → 404 `NO_ENCONTRADO` (ADR-009). Éxito: 201 `{ prestamo: { id, codigo, vehiculoId, usuarioId, estacionOrigenId, inicio, estado } }`.
- **Reloj**: `createApp({ db, ahora })`, con `ahora: () => Date` opcional (por defecto `() => new Date()`); el handler llama a `ahora()` una vez y pasa `now` al dominio. Los tests fijan la hora.
- **`domain/desbloqueo.ts`**: función pura `validarDesbloqueo({ vehiculo, usuario, now, excesos, ocupado })` que devuelve el primer error de R1…R5 o `null`. Orden de E2: R1, R2, R3, R4, R5. R1 compara la hora de `Europe/Madrid` con 07:00–22:00 (22:00 incluida, ver propuesta). R3 usa `bloqueoActivo(excesos, now)`. R5 solo aplica a patinetes con `bateria < 20`.
- **Esquema (`infra/db.ts`)**, nombres en snake_case como `vehiculo`:
  - `usuario(id, nombre, rol)`; semilla `sembrarE2(db)` con u1, u2 y u3.
  - `prestamo(id, codigo UNIQUE, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id, inicio, fin, minutos, estado, excedido)`; fechas en ISO 8601 UTC.
  - `reserva(id, vehiculo_id, usuario_id, creada_en, expira_en, estado)` con `ACTIVA | CONSUMIDA | CADUCADA`.
- **R3**: los excesos son los `fin` de los préstamos del usuario con `excedido = 1`.
- **R4**: ocupado si existe `prestamo` `EN_CURSO` o `reserva` `ACTIVA` del usuario.
- **Código `BC-XXXX`**: 4 caracteres de `A-Z0-9` aleatorios, reintentando si choca con `codigo UNIQUE`. La aleatoriedad vive en `application/`, no en `domain/`.
- **Atomicidad**: crear el préstamo y pasar el vehículo a `EN_USO` en una transacción de better-sqlite3.
- **Estación de origen**: la `estacion_id` del vehículo antes de desbloquear. Un vehículo `DISPONIBLE` sin estación no puede darse (R2 ya excluye `FUERA_DE_ESTACION`).

## Riesgos

- E3 aún no existe: los excesos de u3 se siembran en los tests como filas de `prestamo`. Si E3 cambia dónde se guarda el exceso, R3 se ajusta en un change de OpenSpec.
- Desbloquear una reserva propia es de US-5: aquí un vehículo `RESERVADO` se rechaza con `VEHICULO_NO_DISPONIBLE` y US-5 lo ampliará.
