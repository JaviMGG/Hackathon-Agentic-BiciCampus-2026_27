import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1 } from '../infra/db.js';

// [US-1] Consultar estaciones con su disponibilidad (E1 R1–R4, R7 y CR1 C4).
// Cada test parte de la semilla de E1 sobre una base en memoria nueva.
// Esquema usado para preparar casos (ver design.md):
//   estacion(id, nombre, capacidad, activa) · vehiculo(id, tipo, estacion_id, zona_id, estado, bateria)

type EstacionDto = {
  id: string;
  nombre: string;
  bicisDisponibles: number;
  patinetesDisponibles: number;
  docksLibres: number;
  semaforo: 'VACIA' | 'LLENA' | 'NORMAL';
};

let db: Database;
let app: ReturnType<typeof createApp>;

async function listar(): Promise<EstacionDto[]> {
  const res = await request(app).get('/api/estaciones');
  expect(res.status).toBe(200);
  return res.body as EstacionDto[];
}

function estacion(lista: EstacionDto[], id: string): EstacionDto {
  const e = lista.find((x) => x.id === id);
  if (!e) throw new Error(`${id} no aparece en la respuesta`);
  return e;
}

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  app = createApp({ db });
});

describe('[US-1] GET /api/estaciones', () => {
  it('[US-1] CA1 solo se listan las estaciones activas', async () => {
    const lista = await listar();

    expect(lista).toHaveLength(8);
    expect(lista.map((e) => e.id)).not.toContain('ST-09');
  });

  it('[US-1] CA2 ST-01 muestra su disponibilidad y semáforo', async () => {
    const st01 = estacion(await listar(), 'ST-01');

    expect(st01.nombre).toBe('Ágora');
    expect(st01.bicisDisponibles).toBe(10);
    expect(st01.patinetesDisponibles).toBe(4);
    expect(st01.docksLibres).toBe(2);
    expect(st01.semaforo).toBe('NORMAL');
  });

  it('[US-1] CA3 un vehículo AVERIADO ocupa dock', async () => {
    // La semilla ya trae B-060 AVERIADO en ST-08 (capacidad 16).
    expect(estacion(await listar(), 'ST-08').docksLibres).toBe(9);
  });

  it('[US-1] CA4 un vehículo EN_USO no ocupa dock', async () => {
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = 'P-004'").run();

    expect(estacion(await listar(), 'ST-01').docksLibres).toBe(3);
  });

  it('[US-1] CA5 solo cuentan los vehículos DISPONIBLE', async () => {
    const st08 = estacion(await listar(), 'ST-08');

    expect(st08.bicisDisponibles).toBe(4);
    expect(st08.patinetesDisponibles).toBe(2);
  });

  it('[US-1] CA6 semáforo VACIA sin vehículos DISPONIBLE', async () => {
    // ST-02: todos sus vehículos pasan a RESERVADO o AVERIADO; sigue teniendo docks libres.
    db.prepare("UPDATE vehiculo SET estado = 'RESERVADO' WHERE estacion_id = 'ST-02'").run();
    db.prepare("UPDATE vehiculo SET estado = 'AVERIADO' WHERE id = 'B-011'").run();

    const st02 = estacion(await listar(), 'ST-02');

    expect(st02.docksLibres).toBeGreaterThan(0);
    expect(st02.semaforo).toBe('VACIA');
  });

  it('[US-1] CA7 si se cumplen VACIA y LLENA, gana LLENA', async () => {
    // ST-07 (capacidad 12): sus 6 vehículos pasan a RESERVADO y se añaden 6 AVERIADOS → 12 presentes.
    db.prepare("UPDATE vehiculo SET estado = 'RESERVADO' WHERE estacion_id = 'ST-07'").run();
    const insertar = db.prepare(
      "INSERT INTO vehiculo (id, tipo, estacion_id, zona_id, estado, bateria) VALUES (?, 'BICI', 'ST-07', NULL, 'AVERIADO', NULL)",
    );
    for (let n = 61; n <= 66; n++) insertar.run(`B-0${n}`);

    const st07 = estacion(await listar(), 'ST-07');

    expect(st07.docksLibres).toBe(0);
    expect(st07.semaforo).toBe('LLENA');
  });

  it('[US-1] CA8 estaciones ordenadas por nombre', async () => {
    const nombres = (await listar()).map((e) => e.nombre);

    expect(nombres).toEqual([
      'Acceso Camino de Vera',
      'Ágora',
      'Área Deportiva',
      'Biblioteca General',
      'CPI',
      'ETSA',
      'ETSID',
      'ETSINF',
    ]);
  });

  it('[US-1] CA9 un patinete FUERA_DE_ESTACION no ocupa dock ni cuenta como disponible', async () => {
    // P-017 pertenece a ST-06 (Área Deportiva) en la semilla.
    const antes = estacion(await listar(), 'ST-06');
    db.prepare(
      "UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01' WHERE id = 'P-017'",
    ).run();

    const despues = estacion(await listar(), 'ST-06');

    expect(despues.docksLibres).toBe(antes.docksLibres + 1);
    expect(despues.patinetesDisponibles).toBe(antes.patinetesDisponibles - 1);
  });
});
