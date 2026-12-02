import express from 'express';

// Fábrica de la aplicación Express. Separada de server.ts para poder testearla
// con Supertest sin abrir ningún puerto.
export function createApp() {
  const app = express();

  app.use(express.json());

  // Prefijo fijo del stack: /api
  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  return app;
}
