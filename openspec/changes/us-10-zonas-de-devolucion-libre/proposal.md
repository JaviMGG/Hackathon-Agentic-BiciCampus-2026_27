## Why

Historia **[US-10] Crear zonas de devolución libre** (issue #26, cambio de requisitos CR1, regla C1): el GESTOR crea las zonas, libres o prohibidas, donde se pueden dejar los patinetes. US-9 (devolución libre) y US-11 (recogida) dependen de que existan.

## What Changes

- Nuevo endpoint `POST /api/zonas` con `{ usuarioId, nombre, tipo }`: solo el `GESTOR` puede crear; cualquier otro rol recibe 409 `ROL_NO_AUTORIZADO`. Responde 201 con `{ id, nombre, tipo }`; el id es el siguiente `Z-NN` libre (la primera zona nueva es `Z-04`).
- Nuevo endpoint `GET /api/zonas`: lista las zonas ordenadas por id (CA3, CA6). No hay regla de rol para leer.
- La semilla de CR1 ya existe en `infra/db.ts` (`sembrarE1`): `Z-01` Explanada del Ágora `LIBRE`, `Z-02` Paseo peatonal del Rectorado `PROHIBIDA` y `Z-03` Aparcamiento ETSID `LIBRE`. El test CA3 la fija.
- Códigos genéricos de ADR-009: cuerpo inválido o usuario inexistente → 422 `PETICION_INVALIDA`.

## Capabilities

### New Capabilities
- `zonas`: alta y consulta de zonas libres o prohibidas.

### Modified Capabilities
(ninguna)

## Fuera de alcance

Usar la zona al devolver (US-9), recoger vehículos (US-11), editar o borrar zonas y mostrar zonas en la web.

## Dependencias

Usa la tabla `usuario` y `sembrarE2` de US-6, que deben sembrar los cinco usuarios de E0 (u1–u5: u4 `OPERARIO`, u5 `GESTOR`); el diseño de US-6 habla solo de u1–u3 y hay que ampliarlo. Si US-6 no está fusionada al implementar, se crean aquí con la misma forma.

## Preguntas abiertas

- La épica no define el contrato HTTP de C1: se elige `POST /api/zonas` con `usuarioId` en el cuerpo, como en US-6 y US-7 (la autenticación real está fuera de alcance, E0).
- `GET /api/zonas` no sale de ninguna regla de CR1: se añade para poder comprobar la semilla (CA3) y las zonas creadas (CA6). Si se prefiere no exponerlo, CA3 y CA6 se comprueban contra la base.
- La épica no dice qué pasa con un nombre de zona repetido. Queda fuera hasta que una regla lo defina; ningún criterio lo ejercita.
- El id lo asigna el servidor (`Z-NN`); la épica solo dice que la zona tiene `id`.
