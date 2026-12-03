# BiciCampus · web

Interfaz web de BiciCampus: React + TypeScript (estricto) + Vite.

## Cómo arrancarla

Desde la raíz del repo:

```bash
npm install                    # una vez, para todo el monorepo
npm run dev -w apps/web        # http://localhost:5173
```

La API debe estar levantada en el puerto 3001 (`npm run dev -w apps/api`). Vite redirige todas las peticiones a `/api` hacia esa API, así que el frontend no necesita conocer la URL del backend.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev -w apps/web` | Servidor de desarrollo con recarga en caliente (puerto 5173) |
| `npm run test -w apps/web` | Tests con Vitest (`src/**/*.test.tsx`) |
| `npm run build -w apps/web` | Comprueba tipos con `tsc` y genera la build de producción en `dist/` |
| `npm run lint -w apps/web` | Lint con oxlint |
| `npm run preview -w apps/web` | Sirve la build de producción para probarla localmente |

## Estructura

```
src/
├── App.tsx            Cabecera con el selector de usuario de demo (u1–u5), vista según el rol y zona de avisos
├── VistaUsuario.tsx   USUARIO: mi préstamo, estaciones, búsqueda, incidencias, mi cuenta y bono
├── VistaOperario.tsx  OPERARIO: cola de incidencias, tareas, vehículos fuera de estación, rebalanceo y mantenimiento
├── VistaGestor.tsx    GESTOR: panel de flota
├── api.ts             fetch tipado de /api/... y errores { code, message } (ADR-004)
├── useApi.ts          hooks: carga de datos y estado guardado (localStorage con try/catch)
├── comun.tsx          piezas compartidas (sección, mensajes de error, selector de estación)
├── formato.ts         euros, fechas en Europe/Madrid y etiquetas en castellano
├── App.test.tsx       Test de humo: la app se renderiza
├── vistas.test.tsx    Formato y render de cada vista
└── main.tsx           Punto de entrada: monta <App /> en #root
```

Sin login (E0): el usuario se elige en la cabecera. No hay endpoint para listar los préstamos de un usuario, así que la web
guarda el préstamo y la reserva al crearlos (localStorage, o memoria si no está disponible).

## Notas

- Los tests de la web se ejecutan en entorno `node` y renderizan con `react-dom/server`. No hay jsdom ni Testing Library todavía; si hacen falta interacciones de usuario, se añadirán entonces.
- La configuración de TypeScript de la app (`tsconfig.app.json`) tiene `strict` activado.
