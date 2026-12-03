## Contexto

Mismo endpoint que US-28; aquí se tratan los tipos `RECOGER` y `RECARGAR`.

## Decisiones

- **RECOGER**: reutiliza la regla de CR1 C7 (US-11): `FUERA_DE_ESTACION` → `DISPONIBLE`, `estacion_id` = la indicada, `zona_id` = null, si `presentes < capacidad` (E2 R9); si no, `ESTACION_LLENA` (409).
- **RECARGAR**: `bateria = 100`; sin parámetros.
- La tarea pasa a `HECHA` y se guarda `hecha_en` con el reloj inyectado, todo en una transacción.
