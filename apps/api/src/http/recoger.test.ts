import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// [US-11] Recoger un vehículo fuera de estación (CR1 C7, E2 R8–R9, ADR-009).
// Cada test parte de la semilla de E1 (con las zonas de CR1) + usuarios u1–u5 sobre una base en memoria nueva.
// u1 USUARIO · u4 OPERARIO · u5 GESTOR (E0). Sin reloj: la historia no depende de la hora.

let db: Database;
let app: ReturnType<typeof createApp>;

const recoger = (vehiculoId: string, cuerpo: unknown) =>
  request(app).post(`/api/vehiculos/${vehiculoId}/recoger`).send(cuerpo as object);

type FilaVehiculo = { estado: string; estacion: string | null; zona: string | null; bateria: number | null };
const vehiculo = (id: string) =>
  db
    .prepare('SELECT estado, estacion_id AS estacion, zona_id AS zona, bateria FROM vehiculo WHERE id = ?')
    .get(id) as FilaVehiculo;
const ocupados = (estacionId: string) =>
  (db.prepare('SELECT COUNT(*) AS n FROM vehiculo WHERE estacion_id = ?').get(estacionId) as { n: number }).n;

/** P-017 dejado en la Explanada del Ágora tras una devolución libre (CR1 C4): sin estación ni dock. */
function p017FueraDeEstacion() {
  db.prepare(
    "UPDATE vehiculo SET estado = 'FUERA_DE_ESTACION', estacion_id = NULL, zona_id = 'Z-01', bateria = 17 WHERE id = 'P-017'",
  ).run();
}

const sigueFuera = () => expect(vehiculo('P-017')).toMatchObject({ estado: 'FUERA_DE_ESTACION', estacion: null, zona: 'Z-01' });

beforeEach(() => {
  db = abrirBaseDeDatos();
  sembrarE1(db);
  sembrarE2(db);
  app = createApp({ db });
  p017FueraDeEstacion();
});

describe('[US-11] POST /api/vehiculos/:id/recoger', () => {
  it('[US-11] CA1 el OPERARIO recoge P-017 hacia ST-02', async () => {
    const antes = ocupados('ST-02');

    const res = await recoger('P-017', { usuarioId: 'u4', estacionId: 'ST-02' });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: 'P-017', estado: 'DISPONIBLE', estacionId: 'ST-02', zonaId: null });
    expect(vehiculo('P-017')).toMatchObject({ estado: 'DISPONIBLE', estacion: 'ST-02', zona: null });
    expect(ocupados('ST-02')).toBe(antes + 1);
  });

  it('[US-11] CA2 recoger no recarga la batería: P-017 sigue sin ser reservable', async () => {
    const res = await recoger('P-017', { usuarioId: 'u4', estacionId: 'ST-02' });

    expect(res.status).toBe(200);
    expect(vehiculo('P-017').bateria).toBe(17);
  });

  it('[US-11] CA3 un USUARIO no puede recoger vehículos (ROL_NO_AUTORIZADO)', async () => {
    const res = await recoger('P-017', { usuarioId: 'u1', estacionId: 'ST-02' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    sigueFuera();
  });

  it('[US-11] CA4 recoger en una estación sin docks libres se rechaza (ESTACION_LLENA)', async () => {
    // ST-07 tiene 6 vehículos en la semilla; se completan hasta los 12 de capacidad.
    const insertar = db.prepare(
      "INSERT INTO vehiculo (id, tipo, estacion_id, zona_id, estado, bateria) VALUES (?, 'BICI', 'ST-07', NULL, 'DISPONIBLE', NULL)",
    );
    for (let n = 1; n <= 6; n++) insertar.run(`B-9${n}0`);
    expect(ocupados('ST-07')).toBe(12);

    const res = await recoger('P-017', { usuarioId: 'u4', estacionId: 'ST-07' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_LLENA');
    sigueFuera();
  });

  it('[US-11] CA5 recoger en una estación inactiva se rechaza (ESTACION_NO_OPERATIVA)', async () => {
    const res = await recoger('P-017', { usuarioId: 'u4', estacionId: 'ST-09' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_NO_OPERATIVA');
    sigueFuera();
  });

  it('[US-11] CA6 un GESTOR tampoco puede recoger vehículos (ROL_NO_AUTORIZADO)', async () => {
    const res = await recoger('P-017', { usuarioId: 'u5', estacionId: 'ST-02' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
    sigueFuera();
  });

  it('[US-11] CA7 recoger en una estación que no existe se rechaza (ESTACION_NO_OPERATIVA)', async () => {
    const res = await recoger('P-017', { usuarioId: 'u4', estacionId: 'ST-99' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_NO_OPERATIVA');
    sigueFuera();
  });

  it('[US-11] CA8 si fallan el rol y la estación se devuelve el rol (ROL_NO_AUTORIZADO)', async () => {
    const res = await recoger('P-017', { usuarioId: 'u1', estacionId: 'ST-09' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ROL_NO_AUTORIZADO');
  });

  it('[US-11] CA9 recoger un vehículo que no existe devuelve 404 NO_ENCONTRADO', async () => {
    const res = await recoger('P-999', { usuarioId: 'u4', estacionId: 'ST-02' });

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NO_ENCONTRADO');
  });

  it('[US-11] CA10 una petición sin usuario o sin estación válidos se rechaza con PETICION_INVALIDA', async () => {
    const cuerpos = [{ estacionId: 'ST-02' }, { usuarioId: 'u99', estacionId: 'ST-02' }, { usuarioId: 'u4' }];

    for (const cuerpo of cuerpos) {
      const res = await recoger('P-017', cuerpo);
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('PETICION_INVALIDA');
    }
    sigueFuera();
  });
  it('[US-11] CA11 solo se recoge un vehículo FUERA_DE_ESTACION (VEHICULO_NO_DISPONIBLE)', async () => {
    const antes = vehiculo('B-001');
    expect(antes).toMatchObject({ estado: 'DISPONIBLE', estacion: 'ST-01' });

    const res = await recoger('B-001', { usuarioId: 'u4', estacionId: 'ST-02' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(vehiculo('B-001')).toEqual(antes);

    // Un vehículo EN_USO (préstamo abierto) tampoco se recoge.
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL, zona_id = NULL WHERE id = 'P-017'").run();
    const enUso = await recoger('P-017', { usuarioId: 'u4', estacionId: 'ST-02' });

    expect(enUso.status).toBe(409);
    expect(enUso.body.code).toBe('VEHICULO_NO_DISPONIBLE');
    expect(vehiculo('P-017')).toMatchObject({ estado: 'EN_USO', estacion: null });
  });
});
