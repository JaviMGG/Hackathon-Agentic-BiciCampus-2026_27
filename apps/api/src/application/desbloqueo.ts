// Caso de uso: desbloquear un vehículo (US-6). Lee el estado, llama al dominio y guarda en una transacción.
import { randomInt, randomUUID } from 'node:crypto';
import { excesosDeUsuario } from './bloqueo.js';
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

/**
 * US-5 (design.md): la última reserva del vehículo cuenta si es del usuario y está ACTIVA, o CADUCADA sin
 * ningún préstamo del vehículo iniciado después. Así el titular sigue viendo RESERVA_CADUCADA (CA3) hasta que
 * otro préstamo o reserva use el vehículo, y un tercero se rige por las reglas de US-6 (CA12).
 */
function reservaPropia(
  db: Db,
  vehiculoId: string,
  usuarioId: string,
): { id: string; estado: 'ACTIVA' | 'CADUCADA'; expiraEn: Date } | null {
  const ultima = db
    .prepare(
      `SELECT r.id, r.usuario_id AS usuarioId, r.estado, r.expira_en AS expiraEn,
              EXISTS (SELECT 1 FROM prestamo p WHERE p.vehiculo_id = r.vehiculo_id AND p.inicio > r.creada_en) AS usado
       FROM reserva r WHERE r.vehiculo_id = ? ORDER BY r.creada_en DESC LIMIT 1`,
    )
    .get(vehiculoId) as { id: string; usuarioId: string; estado: string; expiraEn: string; usado: number } | undefined;
  if (!ultima || ultima.usuarioId !== usuarioId) return null;
  if (ultima.estado === 'ACTIVA' || (ultima.estado === 'CADUCADA' && !ultima.usado)) {
    return { id: ultima.id, estado: ultima.estado, expiraEn: new Date(ultima.expiraEn) };
  }
  return null;
}

/** Lectura, validación y escritura en la misma transacción, como reservar (US-4): nadie gana dos veces el vehículo. */
export function desbloquearVehiculo(db: Db, vehiculoId: string, usuarioId: string, now: Date): ResultadoDesbloqueo {
  return db.transaction((): ResultadoDesbloqueo => {
    const usuario = db.prepare('SELECT id FROM usuario WHERE id = ?').get(usuarioId);
    if (!usuario) return { ok: false, code: 'PETICION_INVALIDA' };

    const vehiculo = db
      .prepare('SELECT tipo, estado, bateria, estacion_id AS estacionId FROM vehiculo WHERE id = ?')
      .get(vehiculoId) as
      | { tipo: TipoVehiculo; estado: EstadoVehiculo; bateria: number | null; estacionId: string | null }
      | undefined;
    if (!vehiculo) return { ok: false, code: 'NO_ENCONTRADO' };

    // E3 R5 (US-16): los excesos son el fin de los préstamos finalizados del usuario marcados como excedidos.
    const excesos = excesosDeUsuario(db, usuarioId);

    // E2 R4: un préstamo EN_CURSO o una reserva ACTIVA sin caducar (E2 R6) de OTRO vehículo:
    // la reserva que se desbloquea no cuenta (US-5).
    const ocupado = Boolean(
      db
        .prepare(
          `SELECT 1 FROM prestamo WHERE usuario_id = ? AND estado = 'EN_CURSO'
           UNION ALL
           SELECT 1 FROM reserva WHERE usuario_id = ? AND estado = 'ACTIVA' AND expira_en > ? AND vehiculo_id <> ?
           LIMIT 1`,
        )
        .get(usuarioId, usuarioId, now.toISOString(), vehiculoId),
    );

    const reserva = reservaPropia(db, vehiculoId, usuarioId);

    // Un rechazo (incluido R6) no escribe nada: ni el vehículo ni la reserva cambian (CA3, CA9).
    const error = validarDesbloqueo({ vehiculo, excesos, ocupado, reserva, now });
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

    // US-5: la reserva vigente se consume al iniciar el préstamo (solo puede ser ACTIVA si se ha llegado aquí).
    if (reserva) db.prepare("UPDATE reserva SET estado = 'CONSUMIDA' WHERE id = ? AND estado = 'ACTIVA'").run(reserva.id);
    // El vehículo sale de la estación: EN_USO no ocupa dock (E1 R2) y la estación de origen queda en el préstamo.
    db.prepare(
      `INSERT INTO prestamo (id, codigo, vehiculo_id, usuario_id, estacion_origen_id, inicio, estado, excedido)
       VALUES (?, ?, ?, ?, ?, ?, 'EN_CURSO', 0)`,
    ).run(prestamo.id, prestamo.codigo, vehiculoId, usuarioId, prestamo.estacionOrigenId, prestamo.inicio);
    db.prepare("UPDATE vehiculo SET estado = 'EN_USO', estacion_id = NULL WHERE id = ?").run(vehiculoId);

    return { ok: true, prestamo };
  })();
}
