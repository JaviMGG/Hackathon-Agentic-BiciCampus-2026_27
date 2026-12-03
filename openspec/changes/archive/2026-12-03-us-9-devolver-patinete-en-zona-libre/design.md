## Contexto

Variante de la devolución de US-7 (mismo endpoint `POST /api/prestamos/:id/devolver`, mismo `usuarioId` en el cuerpo, mismo `createApp({ db, ahora })`). Necesita el cobro de US-12 (con el recargo de CR1 C5) y los datos de zonas de `sembrarE1`. Capas http → application → domain → infra (ADR-007); la hora llega como parámetro (`now: Date`).

## Decisiones

- **Una sola devolución**: la validación de US-7 (`validarDevolucion`) se amplía con la rama de zona; no se crea otra ruta. El cuerpo es `{ usuarioId, estacionId }` o `{ usuarioId, zonaId }`, nunca ambos (zod con `refine`; 422 `PETICION_INVALIDA`).
- **`domain/devolucion-libre.ts`**: funciones puras.
  - `validarDevolucionLibre({ prestamo, usuarioId, vehiculoTipo, zona, libresRecientes })`: primer error en el orden de CR1 (`NO_ES_TITULAR`, `DEVOLUCION_LIBRE_NO_PERMITIDA`, `ZONA_PROHIBIDA`, `DEVOLUCION_LIBRE_BLOQUEADA`) o `null`. La zona inexistente (404) se resuelve en `application` antes de llamar.
  - `devolucionesLibresRecientes(fines, now)`: cuenta las que cumplen `fin > now − 7 días`. Máximo 3.
- **HTTP**: mapa de códigos en `apps/api/src/http/` con `ZONA_PROHIBIDA` 409, `DEVOLUCION_LIBRE_BLOQUEADA` 409 y `DEVOLUCION_LIBRE_NO_PERMITIDA` 422 (propuesta, ver propuesta).
- **`application/devolucion.ts`**: tras validar, calcula minutos y excedido (US-7), la batería (E2 R11) y el cobro con `cobrarPrestamo({ ..., devolucionLibre: true })`. `pagadoHoyCent` = `pagadoEnDia(cobros)` sobre los `importe_cent` de los préstamos `FINALIZADO` del usuario del día de la devolución; el recargo no entra.
- **Persistencia**: columnas nuevas en `prestamo`: `zona_destino_id`, `importe_cent`, `recargo_cent`, `bono_aplicado`. Una devolución libre es la que tiene `zona_destino_id`; el recuento de CR1 C6 filtra por él.
- **Bonos**: tabla `bono(usuario_id, tipo, desde, hasta)` leída para `cobrarPrestamo`; la define US-14.
- **Éxito**: en una transacción, préstamo `FINALIZADO` con `zona_destino_id`, vehículo `FUERA_DE_ESTACION` con `zona_id` y `estacion_id = NULL`, batería rebajada. Respuesta 200 `{ prestamo: { ..., zonaDestinoId, importeCent, recargoCent, totalCent } }`.
- **Rechazo**: no escribe nada.

## Riesgos

- Depende de US-7 y de US-12 reabierto por CR1; si cambian su forma, hay que alinear antes de implementar.
- Los HTTP de los tres códigos nuevos son una propuesta sin confirmar.
- La tabla `bono` y las columnas de cobro de `prestamo` no están definidas por ninguna spec aprobada todavía.
