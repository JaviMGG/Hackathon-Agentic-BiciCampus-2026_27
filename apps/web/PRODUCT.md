# Product

<!-- impeccable:product-schema 1 -->

> Escrito sin entrevista: todo sale del brief del equipo (sin preguntas al usuario). Lo inferido va marcado como *(inferido)*.

## Platform

web

## Users
- **Usuario** (alumnado y personal de la UPV): ve estaciones, busca, reserva, desbloquea y devuelve vehículos, consulta su cuenta, contrata un bono y reporta incidencias.
- **Operario**: atiende la cola de incidencias y de tareas (reponer, retirar, recoger, recargar), recoge patinetes y lanza el rebalanceo y el mantenimiento.
- **Gestor**: consulta el panel de flota (disponibilidad, viajes, ingresos, incidencias, tareas, top de estaciones).
- Se cambia de rol con un selector de «usuario de demo», sin login.

## Product Purpose
BiciCampus es el servicio de bicis y patinetes eléctricos compartidos del campus de Vera de la UPV (València): 8 estaciones activas (Ágora, Biblioteca General, ETSINF, ETSID, ETSA, Área Deportiva, CPI, Acceso Camino de Vera) más una en obras, unas 79 bicis y patinetes y zonas de devolución libre para patinetes. Éxito hoy: la demo del pitch de un hackathon ante un jurado, en un portátil y quizá proyectada; tiene que impresionar a primera vista sin dejar de ser una herramienta clara.

## Operating Context
Demo en directo con datos de prueba; portátil y proyector *(inferido: pantalla de 1280 px y luz de sala)*. También debe funcionar en móvil (375 px).

## Capabilities and Constraints
- Interfaz en castellano; importes en euros con coma decimal; horas en Europe/Madrid.
- Sin mapa, GPS, tiempo real ni polling; sin login; sin IA en el producto.
- React 19 + Vite, CSS escrito a mano, sin dependencias npm nuevas (SVG inline, CSS y Web Animations API).
- Errores de la API siempre como `{ code, message }` en una zona `role="alert"`.

## Brand Commitments
Nombre «BiciCampus». Tono universitario, mediterráneo, enérgico y amable. No hay logo ni paleta previa obligatoria.

## Evidence on Hand
Solo datos de prueba de la API local (estaciones, vehículos, incidencias, tareas, panel). No hay testimonios, cifras reales ni fotos: no se inventan.

## Product Principles
- La herramienta manda: cada acción visible y con su resultado claro.
- Lo visual cuenta datos reales (docks, bicis, batería), no decora.
- El movimiento acompaña y se apaga con `prefers-reduced-motion`.

## Accessibility & Inclusion
Labels en todos los campos, contraste AA, foco visible, `prefers-reduced-motion`, responsive sin scroll horizontal.
