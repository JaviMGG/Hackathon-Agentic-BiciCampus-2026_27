import { beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import type { Database } from 'better-sqlite3';
import { createApp } from '../app.js';
import { abrirBaseDeDatos, sembrarE1, sembrarE2 } from '../infra/db.js';

// [US-7] Devolver un vehículo (E2 R7–R12, CR1 C2 con estacionId, ADR-009).
// Cada test parte de la semilla de E1 + usuarios u1–u3 sobre una base en memoria nueva.
// La hora se inyecta en createApp (ADR-007); Europe/Madrid en diciembre es UTC+1.

const INICIO = '2026-12-01T09:10:00+01:00';
const PRESTAMO = 'pr01';

let db: Database;

const dia = (hora: string) => `2026-12-01T${hora}+01:00`;

function devolver(ahora: string, prestamoId: string, cuerpo: unknown) {
  const app = createApp({ db, ahora: () => new Date(ahora) });
  return request(app).post(`/api/prestamos/${prestamoId}/devolver`).send(cuerpo as object);
}

/** Préstamo EN_CURSO de `usuarioId` con `vehiculoId`, que pasa a EN_USO y sale de su estación. */
function iniciarPrestamo(usuarioId: string, vehiculoId: string, inicio: string = INICIO, id: string = PRESTAMO) {
  db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = ?").run(vehiculoId);
  db.prepare(
    `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, estacion_destino_id,
                           inicio, fin, minutos, estado, excedido)
     VALUES (?, ?, ?, ?, 'ST-01', NULL, ?, NULL, NULL, 'EN_CURSO', 0)`,
  ).run(id, `BC-${id.toUpperCase()}`, vehiculoId, usuarioId, new Date(inicio).toISOString());
}

type FilaPrestamo = {
  estado: string;
  destino: string | null;
  minutos: number | null;
  excedido: number;
};
const prestamo = (id: string = PRESTAMO) =>
  db
    .prepare('SELECT estado, estacion_destino_id AS destino, minutos, excedido FROM prestamo WHERE id = ?')
    .get(id) as FilaPrestamo;

type FilaVehiculo = { estado: string; estacion: string | null; bateria: number | null };
const vehiculo = (id: string) =>
  db
    .prepare('SELECT estado, estacion_id AS estacion, bateria FROM vehiculo WHERE id = ?')
    .get(id) as FilaVehiculo;

beforeEach(() => {
  db = abrirBaseDeDatos();
  sembrarE1(db);
  sembrarE2(db);
});

describe('[US-7] POST /api/prestamos/:id/devolver', () => {
  it('[US-7] CA1 solo el titular puede devolver (NO_ES_TITULAR)', async () => {
    iniciarPrestamo('u1', 'B-001');

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u2', estacionId: 'ST-05' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('NO_ES_TITULAR');
    expect(prestamo().estado).toBe('EN_CURSO');
  });

  it('[US-7] CA2 devolver en una estación inactiva se rechaza (ESTACION_NO_OPERATIVA)', async () => {
    iniciarPrestamo('u1', 'B-001');

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-09' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_NO_OPERATIVA');
  });

  it('[US-7] CA3 devolver en una estación inexistente se rechaza (ESTACION_NO_OPERATIVA)', async () => {
    iniciarPrestamo('u1', 'B-001');

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-99' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_NO_OPERATIVA');
  });

  it('[US-7] CA4 devolver en una estación sin docks libres se rechaza (ESTACION_LLENA)', async () => {
    iniciarPrestamo('u1', 'B-001');
    // ST-07 tiene 6 vehículos en la semilla; se completan hasta los 12 de capacidad.
    const insertar = db.prepare(
      "INSERT INTO vehiculo (id, tipo, estacion_id, zona_id, estado, bateria) VALUES (?, 'BICI', 'ST-07', NULL, 'DISPONIBLE', NULL)",
    );
    for (let n = 1; n <= 6; n++) insertar.run(`B-9${n}0`);
    const ocupados = db.prepare("SELECT COUNT(*) AS n FROM vehiculo WHERE estacion_id = 'ST-07'").get() as { n: number };
    expect(ocupados.n).toBe(12);

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-07' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('ESTACION_LLENA');
    expect(prestamo().estado).toBe('EN_CURSO');
  });

  it('[US-7] CA5 si fallan R7 y R8 se devuelve la primera de la tabla (NO_ES_TITULAR)', async () => {
    iniciarPrestamo('u1', 'B-001');

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u2', estacionId: 'ST-09' });

    expect(res.status).toBe(409);
    expect(res.body.code).toBe('NO_ES_TITULAR');
  });

  it('[US-7] CA6 devolver B-001 en ST-05 a las 09:50', async () => {
    iniciarPrestamo('u1', 'B-001');

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05' });

    expect(res.status).toBe(200);
    expect(res.body.prestamo.minutos).toBe(40);
    expect(prestamo()).toMatchObject({ estado: 'FINALIZADO', destino: 'ST-05', minutos: 40 });
    expect(vehiculo('B-001')).toMatchObject({ estado: 'DISPONIBLE', estacion: 'ST-05' });
  });

  it('[US-7] CA7 los minutos se redondean hacia arriba', async () => {
    iniciarPrestamo('u1', 'B-001');

    const res = await devolver(dia('09:50:30'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05' });

    expect(res.status).toBe(200);
    expect(res.body.prestamo.minutos).toBe(41);
  });

  it('[US-7] CA8 un patinete devuelto tras 10 minutos pierde 3 puntos de batería', async () => {
    iniciarPrestamo('u1', 'P-017');

    const res = await devolver(dia('09:20:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05' });

    expect(res.status).toBe(200);
    expect(vehiculo('P-017').bateria).toBe(17);
  });

  it('[US-7] CA9 la batería de un patinete no baja de 0', async () => {
    db.prepare("UPDATE vehiculo SET bateria = 2 WHERE id = 'P-020'").run();
    iniciarPrestamo('u1', 'P-020');

    const res = await devolver(dia('09:20:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05' });

    expect(res.status).toBe(200);
    expect(vehiculo('P-020').bateria).toBe(0);
  });

  it('[US-7] CA10 una bici no cambia al devolverla', async () => {
    iniciarPrestamo('u1', 'B-001');

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05' });

    expect(res.status).toBe(200);
    expect(vehiculo('B-001').bateria).toBeNull();
  });

  it('[US-7] CA11 un préstamo de más de 4 h se marca excedido', async () => {
    iniciarPrestamo('u1', 'B-001');

    const res = await devolver(dia('13:30:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05' });

    expect(res.status).toBe(200);
    expect(res.body.prestamo.excedido).toBe(true);
    expect(prestamo().excedido).toBe(1);
  });

  it('[US-7] CA12 exactamente 4 h no es exceso (valor límite)', async () => {
    iniciarPrestamo('u1', 'B-001');

    const res = await devolver(dia('13:10:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05' });

    expect(res.status).toBe(200);
    expect(res.body.prestamo.excedido).toBe(false);
  });

  it('[US-7] CA13 pasadas 4 h 01 min sí es exceso', async () => {
    iniciarPrestamo('u1', 'B-001');

    const res = await devolver(dia('13:11:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05' });

    expect(res.status).toBe(200);
    expect(res.body.prestamo.excedido).toBe(true);
  });

  it('[US-7] CA14 devolver después de las 22:00 es posible', async () => {
    iniciarPrestamo('u1', 'B-001');

    const res = await devolver(dia('22:05:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05' });

    expect(res.status).toBe(200);
    expect(prestamo().estado).toBe('FINALIZADO');
  });

  it('[US-7] CA15 devolver con estacionId sigue funcionando tras el cambio de contrato (CR1 C2)', async () => {
    iniciarPrestamo('u1', 'B-001');

    const res = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05' });

    expect(res.status).toBe(200);
    expect(res.body.prestamo.minutos).toBe(40);
    expect(vehiculo('B-001')).toMatchObject({ estado: 'DISPONIBLE', estacion: 'ST-05' });
  });

  it('[US-7] CA16 un patinete devuelto en menos de 3 minutos no pierde batería', async () => {
    iniciarPrestamo('u1', 'P-017');

    const res = await devolver(dia('09:12:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05' });

    expect(res.status).toBe(200);
    expect(res.body.prestamo.minutos).toBe(2);
    expect(vehiculo('P-017').bateria).toBe(20);
  });

  it('[US-7] CA17 la batería se calcula con los minutos redondeados hacia arriba', async () => {
    iniciarPrestamo('u1', 'P-017');

    const res = await devolver(dia('09:12:30'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05' });

    expect(res.status).toBe(200);
    expect(res.body.prestamo.minutos).toBe(3);
    expect(vehiculo('P-017').bateria).toBe(19);
  });

  it('[US-7] CA18 devolver un préstamo que no existe devuelve 404 NO_ENCONTRADO', async () => {
    const res = await devolver(dia('09:50:00'), 'no-existe', { usuarioId: 'u1', estacionId: 'ST-05' });

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NO_ENCONTRADO');
  });

  it('[US-7] CA19 una petición sin usuario válido, o sin estación ni zona, se rechaza con PETICION_INVALIDA', async () => {
    iniciarPrestamo('u1', 'B-001');
    const cuerpos = [{ estacionId: 'ST-05' }, { usuarioId: 'u99', estacionId: 'ST-05' }, { usuarioId: 'u1' }];

    for (const cuerpo of cuerpos) {
      const res = await devolver(dia('09:50:00'), PRESTAMO, cuerpo);
      expect(res.status).toBe(422);
      expect(res.body.code).toBe('PETICION_INVALIDA');
    }
    expect(prestamo().estado).toBe('EN_CURSO');
    expect(vehiculo('B-001').estado).toBe('EN_USO');
  });

  it('[US-7] CA20 devolver un préstamo ya FINALIZADO devuelve 404 NO_ENCONTRADO y no lo vuelve a cerrar', async () => {
    iniciarPrestamo('u1', 'B-001');
    const primera = await devolver(dia('09:50:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-05' });
    expect(primera.status).toBe(200);
    // Otra persona ya se ha llevado B-001 de ST-05.
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = 'B-001'").run();
    const antes = prestamo();
    expect(antes).toEqual({ estado: 'FINALIZADO', destino: 'ST-05', minutos: 40, excedido: 0 });

    const res = await devolver(dia('10:30:00'), PRESTAMO, { usuarioId: 'u1', estacionId: 'ST-02' });

    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NO_ENCONTRADO');
    expect(prestamo()).toEqual(antes);
    expect(vehiculo('B-001')).toMatchObject({ estado: 'EN_USO', estacion: null });
  });
});
