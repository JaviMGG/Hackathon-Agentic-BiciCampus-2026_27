import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { abrirBaseDeDatos } from './infra/db.js';

describe('smoke: API', () => {
  it('GET /api/health responde 200 con status ok', async () => {
    const res = await request(createApp()).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

describe('seguridad E1: gestión de errores (ADR-004, ADR-009)', () => {
  it('[SEG-E1] cuerpo JSON mal formado responde 422 PETICION_INVALIDA sin traza', async () => {
    const res = await request(createApp())
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"roto":');

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(typeof res.body.message).toBe('string');
    expect(res.text).not.toMatch(/node_modules|\.ts|\.js|at /);
  });

  it('[SEG-E1] un error imprevisto responde 500 INTERNAL_ERROR sin detalles internos', async () => {
    const db = abrirBaseDeDatos();
    db.close(); // cualquier consulta lanza una excepción de SQLite
    const silencio = vi.spyOn(console, 'error').mockImplementation(() => {});

    const res = await request(createApp({ db })).get('/api/estaciones');

    expect(res.status).toBe(500);
    expect(res.body.code).toBe('INTERNAL_ERROR');
    expect(res.text).not.toMatch(/SQLite|database|node_modules|\.ts|at /i);
    expect(silencio).toHaveBeenCalled(); // el detalle va al log del servidor
    silencio.mockRestore();
  });

  it('[SEG-E1] no expone la cabecera X-Powered-By', async () => {
    const res = await request(createApp()).get('/api/health');

    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
