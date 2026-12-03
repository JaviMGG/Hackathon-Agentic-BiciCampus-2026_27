## Contexto

Solo lectura; agrega datos de vehículos, préstamos, incidencias y tareas. Reglas puras con el reloj inyectado (ADR-007); día natural en Europe/Madrid.

## Decisiones

- **`domain/panel.ts`**: `calcularPanel(datos, now)` con funciones para cada KPI. Disponibilidad = `DISPONIBLE ÷ (total − AVERIADO) × 100` a 1 decimal; ingresos en céntimos enteros (reglas de dominio: nunca coma flotante).
- **Últimos 7 días**: desde `now − 7 días` hasta `now`; se usa para el top 3 (por `inicio`) y para el tiempo medio (por `hecha_en`).
- **Tiempo medio**: media de `hecha_en − creada_en` en minutos de las tareas `HECHA` de esa ventana, `Math.ceil`; `null` si no hay ninguna.
- **`http/panel.ts`**: `GET /panel` con `usuarioId` validado con zod; rol GESTOR (u5 en la semilla), si no 409 `ROL_NO_AUTORIZADO`.
- **Top 3**: orden por salidas descendentes y desempate por id de estación.
