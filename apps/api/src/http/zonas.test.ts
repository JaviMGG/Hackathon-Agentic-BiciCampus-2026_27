import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// [US-10] Crear zonas de devolución libre (CR1 C1, ADR-009).
// Cada test parte de la semilla de E1 (con las zonas de CR1) + usuarios u1–u5 sobre una base en memoria nueva.
// u1 USUARIO · u4 OPERARIO · u5 GESTOR (E0). Sin reloj: la historia no depende de la hora.

let db: Database;
let app: ReturnType<typeof createApp>;

const crear = (cuerpo: unknown) => request(app).post('/api/zonas').send(cuerpo as object);
const listar = () => request(app).get('/api/zonas');
const totalZonas = () => (db.prepare('SELECT COUNT(*) AS n FROM zona').get() as { n: number }).n;

type ZonaDto = { id: string; nombre: string; tipo: 'LIBRE' | 'PROHIBIDA' };

beforeEach(() => {
  db = abrirBaseDeDatos();
  sembrarE1(db);
  sembrarE2(db);
  app = createApp({ db });
});

describe('[US-10] POST y GET /api/zonas', () => {
  it('[US-10] CA1 el GESTOR crea una zona de tipo LIBRE', async () => {
    const res = await crear({ usuarioId: 'u5', nombre: 'Parque Científico', tipo: 'LIBRE' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 'Z-04', nombre: 'Parque Científico', tipo: 'LIBRE' });
    const fila = db.prepare("SELECT id, nombre, tipo FROM zona WHERE id = 'Z-04'").get();
    expect(fila).toEqual({ id: 'Z-04', nombre: 'Parque Científico', tipo: 'LIBRE' });
  });

  it('[US-10] CA2 un USUARIO no puede crear zonas (ROL_NO_AUTORIZADO)', async () => {
    const res = await crear({ usuarioId: 'u1', nombre: 'Parque Científico', tipo: 'LIBRE' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(totalZonas()).toBe(3);
  });

  it('[US-10] CA3 las tres zonas sembradas existen con su tipo', async () => {
    const res = await listar();

    expect(res.status).toBe(200);
    expect(res.body as ZonaDto[]).toEqual([
      { id: 'Z-01', nombre: 'Explanada del Ágora', tipo: 'LIBRE' },
      { id: 'Z-02', nombre: 'Paseo peatonal del Rectorado', tipo: 'PROHIBIDA' },
      { id: 'Z-03', nombre: 'Aparcamiento ETSID', tipo: 'LIBRE' },
    ]);
  });

  it('[US-10] CA4 el GESTOR crea una zona de tipo PROHIBIDA', async () => {
    const res = await crear({ usuarioId: 'u5', nombre: 'Jardín Botánico', tipo: 'PROHIBIDA' });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: 'Z-04', nombre: 'Jardín Botánico', tipo: 'PROHIBIDA' });
  });

  it('[US-10] CA5 un OPERARIO tampoco puede crear zonas (ROL_NO_AUTORIZADO)', async () => {
    const res = await crear({ usuarioId: 'u4', nombre: 'Parque Científico', tipo: 'LIBRE' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    expect(totalZonas()).toBe(3);
  });

  it('[US-10] CA6 una zona creada aparece al consultar las zonas', async () => {
    await crear({ usuarioId: 'u5', nombre: 'Parque Científico', tipo: 'LIBRE' });

    const res = await listar();

    expect(res.status).toBe(200);
    const zonas = res.body as ZonaDto[];
    expect(zonas.map((z) => z.id)).toEqual(['Z-01', 'Z-02', 'Z-03', 'Z-04']);
    expect(zonas[3]).toEqual({ id: 'Z-04', nombre: 'Parque Científico', tipo: 'LIBRE' });
  });

  it('[US-10] CA7 un tipo de zona desconocido se rechaza con PETICION_INVALIDA', async () => {
    const res = await crear({ usuarioId: 'u5', nombre: 'Parque Científico', tipo: 'MIXTA' });

    expect(res.status).toBe(422);
    expect(res.body.code).toBe('PETICION_INVALIDA');
    expect(totalZonas()).toBe(3);
  });

  it('[US-10] CA8 una zona sin nombre se rechaza con PETICION_INVALIDA', async () => {
    for (const cuerpo of [{ usuarioId: 'u5', nombre: '', tipo: 'LIBRE' }, { usuarioId: 'u5', tipo: 'LIBRE' }]) {
      const res = await crear(cuerpo);
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('PETICION_INVALIDA');
    }
    expect(totalZonas()).toBe(3);
  });

  it('[US-10] CA9 una petición sin usuario válido se rechaza con PETICION_INVALIDA', async () => {
    for (const cuerpo of [
      { nombre: 'Parque Científico', tipo: 'LIBRE' },
      { usuarioId: 'u99', nombre: 'Parque Científico', tipo: 'LIBRE' },
    ]) {
      const res = await crear(cuerpo);
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('PETICION_INVALIDA');
    }
    expect(totalZonas()).toBe(3);
  });
});
