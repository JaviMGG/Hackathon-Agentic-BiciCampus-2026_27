import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from './app.js';
import { abrirBaseDeDatos, sembrarE1 } from './infra/db.js';

// Auditorías de seguridad E2 #4, E3 (heredado de E1) y E4 #5: los 4xx de express.json() que no son JSON mal formado
// responden 422 PETICION_INVALIDA con { code, message } y no se registran como fallo del servidor.

let db: Database;
let consola: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  consola = vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
  consola.mockRestore();
});

describe('[seguridad-E1–E4] cuerpos que express.json() no acepta', () => {
  it('un cuerpo de más de 100 kB responde 422 PETICION_INVALIDA sin console.error', async () => {
    const cuerpo = JSON.stringify({ nombre: 'x'.repeat(101 * 1024), tipo: 'LIBRE' });
    const res = await request(createApp({ db }))
      .post('/api/zonas')
      .set('Content-Type', 'application/json')
      .send(cuerpo);

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ code: 'PETICION_INVALIDA', message: expect.any(String) });
    expect(consola).not.toHaveBeenCalled();
  });

  it('un charset no soportado responde 422 PETICION_INVALIDA sin console.error', async () => {
    const res = await request(createApp({ db }))
      .post('/api/zonas')
      .set('Content-Type', 'application/json; charset=klingon')
      .send('{"nombre":"Zona","tipo":"LIBRE"}');

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ code: 'PETICION_INVALIDA', message: expect.any(String) });
    expect(consola).not.toHaveBeenCalled();
  });

  it('una codificación no soportada responde 422 PETICION_INVALIDA sin console.error', async () => {
    const res = await request(createApp({ db }))
      .post('/api/zonas')
      .set('Content-Type', 'application/json')
      .set('Content-Encoding', 'klingon')
      .send('{"nombre":"Zona","tipo":"LIBRE"}');

    expect(res.status).toBe(422);
    expect(res.body).toEqual({ code: 'PETICION_INVALIDA', message: expect.any(String) });
    expect(consola).not.toHaveBeenCalled();
  });
});
