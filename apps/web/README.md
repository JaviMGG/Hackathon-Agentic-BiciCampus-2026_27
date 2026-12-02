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
├── App.tsx        Componente raíz (shell mínima, pendiente de pantallas)
├── App.test.tsx   Test de humo: la app se renderiza
└── main.tsx       Punto de entrada: monta <App /> en #root
```

## Notas

- Los tests de la web se ejecutan en entorno `node` y renderizan con `react-dom/server`. No hay jsdom ni Testing Library todavía; si hacen falta interacciones de usuario, se añadirán entonces.
- La configuración de TypeScript de la app (`tsconfig.app.json`) tiene `strict` activado.
