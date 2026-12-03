// Caso de uso: desbloquear un vehículo (US-6). Lee el estado, llama al dominio y guarda en una transacción.
import { randomInt, randomUUID } from 'node:crypto';
import { validarDesbloqueo, type ErrorDesbloqueo } from '../domain/desbloqueo.js';
import type { EstadoVehiculo, TipoVehiculo } from '../domain/estaciones.js';
import type { Db } from '../infra/db.js';

export interface PrestamoCreado {
  id: string;
  codigo: string;
  vehiculoId: string;
  usuarioId: string;
  estacionOrigenId: string | null;
  inicio: string;
  estado: 'EN_CURSO';
}

export type ResultadoDesbloqueo =
  | { ok: true; prestamo: PrestamoCreado }
  | { ok: false; code: ErrorDesbloqueo | 'NO_ENCONTRADO' | 'PETICION_INVALIDA' };

const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';

/** E2 (diccionario): `BC-` + 4 caracteres alfanuméricos en mayúsculas, único. La aleatoriedad vive aquí, no en domain/. */
function nuevoCodigo(db: Db): string {
  const existe = db.prepare('SELECT 1 FROM prestamo WHERE codigo = ?');
  for (;;) {
    const codigo = `BC-${Array.from({ length: 4 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('')}`;
    if (!existe.get(codigo)) return codigo;
  }
}

export function desbloquearVehiculo(db: Db, vehiculoId: string, usuarioId: string, now: Date): ResultadoDesbloqueo {
  const usuario = db.prepare('SELECT id FROM usuario WHERE id = ?').get(usuarioId);
  if (!usuario) return { ok: false, code: 'PETICION_INVALIDA' };

  const vehiculo = db
    .prepare('SELECT tipo, estado, bateria, estacion_id AS estacionId FROM vehiculo WHERE id = ?')
    .get(vehiculoId) as
    | { tipo: TipoVehiculo; estado: EstadoVehiculo; bateria: number | null; estacionId: string | null }
    | undefined;
  if (!vehiculo) return { ok: false, code: 'NO_ENCONTRADO' };

  // E3 R5: los excesos son el fin de los préstamos del usuario marcados como excedidos.
  const excesos = (
    db.prepare('SELECT fin FROM prestamo WHERE usuario_id = ? AND excedido = 1 AND fin IS NOT NULL').all(usuarioId) as Array<{
      fin: string;
    }>
  ).map((f) => new Date(f.fin));

  // E2 R4: un préstamo EN_CURSO o una reserva ACTIVA que aún no ha caducado (E2 R6).
  const ocupado = Boolean(
    db
      .prepare(
        `SELECT 1 FROM prestamo WHERE usuario_id = ? AND estado = 'EN_CURSO'
         UNION ALL
         SELECT 1 FROM reserva WHERE usuario_id = ? AND estado = 'ACTIVA' AND expira_en > ?
         LIMIT 1`,
      )
      .get(usuarioId, usuarioId, now.toISOString()),
  );

  const error = validarDesbloqueo({ vehiculo, excesos, ocupado, now });
  if (error) return { ok: false, code: error };

  const prestamo: PrestamoCreado = {
    id: randomUUID(),
    codigo: nuevoCodigo(db),
    vehiculoId,
    usuarioId,
    estacionOrigenId: vehiculo.estacionId,
    inicio: now.toISOString(),
    estado: 'EN_CURSO',
  };

  // El vehículo sale de la estación: EN_USO no ocupa dock (E1 R2) y la estación de origen queda en el préstamo.
  db.transaction(() => {
    db.prepare(
      `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, inicio, estado, excedido)
       VALUES (?, ?, ?, ?, ?, ?, 'EN_CURSO', 0)`,
    ).run(prestamo.id, prestamo.codigo, vehiculoId, usuarioId, prestamo.estacionOrigenId, prestamo.inicio);
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = ?").run(vehiculoId);
  })();

  return { ok: true, prestamo };
}
