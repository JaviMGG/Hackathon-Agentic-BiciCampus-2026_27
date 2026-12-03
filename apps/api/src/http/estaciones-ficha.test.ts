import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1 } from '../infra/db.js';

// [US-2] Ver la ficha de una estación (E1 R1, R2, R3, R6, R7).
// Cada test parte de la semilla de E1 sobre una base en memoria nueva.

type VehiculoDto = {
  id: string;
  tipo: 'BICI' | 'PATINETE';
  estado: string;
  bateria: number | null;
  reservable: boolean;
  marca: string | null;
};

type FichaDto = {
  id: string;
  nombre: string;
  bicisDisponibles: number;
  patinetesDisponibles: number;
  docksLibres: number;
  vehiculos: VehiculoDto[];
};

let app: ReturnType<typeof createApp>;

async function ficha(id: string) {
  return request(app).get(`/api/estaciones/${id}`);
}

function vehiculo(f: FichaDto, id: string): VehiculoDto {
  const v = f.vehiculos.find((x) => x.id === id);
  if (!v) throw new Error(`${id} no aparece en la ficha`);
  return v;
}

beforeEach(() => {
  const db = abrirBaseDeDatos(':memory:');
  sembrarE1(db);
  app = createApp({ db });
});

describe('[US-2] GET /api/estaciones/:id', () => {
  it('[US-2] CA1 ficha de ST-08 con una bici averiada', async () => {
    const res = await ficha('ST-08');

    expect(res.status).toBe(200);
    const f = res.body as FichaDto;
    expect(f.bicisDisponibles).toBe(4);
    expect(f.patinetesDisponibles).toBe(2);
    expect(f.docksLibres).toBe(9);
    expect(f.vehiculos).toHaveLength(7);
    expect(vehiculo(f, 'B-060').estado).toBe('AVERIADO');
  });

  it('[US-2] CA2 una estación inactiva no tiene ficha', async () => {
    // Contraste: una ruta inexistente también daría 404, así que la activa debe responder 200.
    expect((await ficha('ST-01')).status).toBe(200);

    const res = await ficha('ST-09');

    expect(res.status).toBe(404);
  });

  it('[US-2] CA3 patinete con batería baja en la ficha', async () => {
    const res = await ficha('ST-07');

    expect(res.status).toBe(200);
    const p018 = vehiculo(res.body as FichaDto, 'P-018');
    expect(p018.bateria).toBe(19);
    expect(p018.reservable).toBe(false);
    expect(p018.marca).toBe('batería baja');
  });

  it('[US-2] CA4 patinete con batería 20 % en el límite no lleva la marca', async () => {
    // P-017 (batería 20 %) está en ST-06 en la semilla.
    const res = await ficha('ST-06');

    expect(res.status).toBe(200);
    const p017 = vehiculo(res.body as FichaDto, 'P-017');
    expect(p017.bateria).toBe(20);
    expect(p017.marca).toBeNull();
    expect(p017.reservable).toBe(true);
  });

  it('[US-2] CA5 vehículos de la ficha ordenados por id', async () => {
    const res = await ficha('ST-01');

    expect(res.status).toBe(200);
    const ids = (res.body as FichaDto).vehiculos.map((v) => v.id);
    expect(ids).toEqual([
      'B-001', 'B-002', 'B-003', 'B-004', 'B-005', 'B-006', 'B-007', 'B-008', 'B-009', 'B-010',
      'P-001', 'P-002', 'P-003', 'P-004',
    ]);
  });

  it('[US-2] CA6 estación inexistente o inactiva responde 404 con code NO_ENCONTRADO', async () => {
    // ADR-004 + ADR-009: recurso inexistente → 404 { code: 'NO_ENCONTRADO', message }.
    for (const id of ['ST-99', 'ST-09']) {
      const res = await ficha(id);

      expect(res.status).toBe(404);
      expect(res.body.code).toBe('NO_ENCONTRADO');
      expect(typeof res.body.message).toBe('string');
    }
  });
});
