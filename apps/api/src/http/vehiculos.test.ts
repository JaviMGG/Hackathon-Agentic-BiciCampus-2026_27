import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1 } from '../infra/db.js';

// [US-3] Buscar vehículos con filtros combinables (E1 R1, R5, R6, R7 y CR1 C4, C8).
// Cada test parte de la semilla de E1 sobre una base en memoria nueva.

type VehiculoDto = {
  id: string;
  tipo: 'BICI' | 'PATINETE';
  estado: string;
  zonaId: string | null;
  reservable: boolean;
  marca: string | null;
};

let db: Database;
let app: ReturnType<typeof createApp>;

async function buscar(query: string): Promise<VehiculoDto[]> {
  const res = await request(app).get(`/api/vehiculos${query}`);
  expect(res.status).toBe(200);
  return res.body as VehiculoDto[];
}

/** Ids con prefijo y rango numérico inclusivo: rango('P', 1, 17) → P-001 … P-017. */
function rango(prefijo: 'B' | 'P', desde: number, hasta: number): string[] {
  const ids: string[] = [];
  for (let n = desde; n <= hasta; n++) ids.push(`${prefijo}-${String(n).padStart(3, '0')}`);
  return ids;
}

const ids = (lista: VehiculoDto[]) => lista.map((v) => v.id);

function p017FueraDeEstacion() {
  db.prepare(
    "UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01' WHERE id = 'P-017'",
  ).run();
}

beforeEach(() => {
  db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  app = createApp({ db });
});

describe('[US-3] GET /api/vehiculos', () => {
  it('[US-3] CA1 patinetes con batería mínima 20 %', async () => {
    const lista = await buscar('?tipo=PATINETE&bateriaMin=20');

    expect(ids(lista)).toEqual(rango('P', 1, 17));
    expect(lista).toHaveLength(17);
  });

  it('[US-3] CA2 justo por debajo del límite se excluye P-017', async () => {
    const lista = await buscar('?tipo=PATINETE&bateriaMin=21');

    expect(ids(lista)).toEqual(rango('P', 1, 16));
    expect(ids(lista)).not.toContain('P-017');
  });

  it('[US-3] CA3 bicis con batería mínima no devuelve nada', async () => {
    expect(await buscar('?tipo=BICI&bateriaMin=50')).toEqual([]);
  });

  it('[US-3] CA4 sin tipo, bateriaMin solo devuelve patinetes', async () => {
    const lista = await buscar('?bateriaMin=50');

    expect(ids(lista)).toEqual(rango('P', 1, 13));
    expect(lista.every((v) => v.tipo === 'PATINETE')).toBe(true);
  });

  it('[US-3] CA5 filtros combinados con Y', async () => {
    const lista = await buscar('?tipo=BICI&estacionId=ST-08&soloDisponibles=true');

    expect(ids(lista)).toEqual(rango('B', 56, 59));
    expect(ids(lista)).not.toContain('B-060');
  });

  it('[US-3] CA6 sin soloDisponibles aparecen también los no disponibles', async () => {
    const lista = await buscar('?tipo=BICI&estacionId=ST-08');

    expect(ids(lista)).toEqual(rango('B', 56, 60));
    expect(lista).toHaveLength(5);
  });

  it('[US-3] CA7 patinete con batería baja en la búsqueda', async () => {
    const lista = await buscar('?tipo=PATINETE&estacionId=ST-07');

    const p018 = lista.find((v) => v.id === 'P-018');
    expect(p018).toBeDefined();
    expect(p018?.reservable).toBe(false);
    expect(p018?.marca).toBe('batería baja');
  });

  it('[US-3] CA8 vehículos de una estación inactiva no se muestran', async () => {
    db.prepare(
      "INSERT INTO vehiculo (id, tipo, estacion_id, zona_id, estado, bateria) VALUES ('B-099', 'BICI', 'ST-09', NULL, 'DISPONIBLE', NULL)",
    ).run();

    expect(await buscar('?estacionId=ST-09')).toEqual([]);
  });

  it('[US-3] CA9 vehículos ordenados por id', async () => {
    const lista = await buscar('?tipo=PATINETE');

    expect(ids(lista)).toEqual(rango('P', 1, 20));
  });

  it('[US-3] CA10 el catálogo muestra un patinete FUERA_DE_ESTACION con su zona', async () => {
    p017FueraDeEstacion();

    const lista = await buscar('?tipo=PATINETE&estado=FUERA_DE_ESTACION');

    expect(ids(lista)).toEqual(['P-017']);
    expect(lista[0]?.zonaId).toBe('Z-01');
  });

  it('[US-3] CA11 un vehículo FUERA_DE_ESTACION no aparece como disponible', async () => {
    p017FueraDeEstacion();

    const lista = await buscar('?tipo=PATINETE&estado=DISPONIBLE');

    expect(ids(lista)).not.toContain('P-017');
    expect(lista).toHaveLength(19);
  });

  it('[US-3] CA12 filtros inválidos devuelven 422 PETICION_INVALIDA (ADR-009)', async () => {
    for (const query of ['?tipo=PATINETE&bateriaMin=150', '?tipo=COCHE']) {
      const res = await request(app).get(`/api/vehiculos${query}`);

      expect(res.status).toBe(422);
      expect(res.body.code).toBe('PETICION_INVALIDA');
      expect(typeof res.body.message).toBe('string');
    }
  });
});
