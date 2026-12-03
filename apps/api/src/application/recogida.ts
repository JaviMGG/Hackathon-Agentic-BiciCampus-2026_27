// Caso de uso: recoger un vehículo fuera de estación (US-11, CR1 C7). Lee el estado, llama al dominio y guarda.
import { puedeRecoger, validarEstacionDestino, type ErrorEstacionDestino, type Rol } from '../domain/recogida.js';
import type { Db } from '../infra/db.js';

export interface VehiculoRecogido {
  id: string;
  estado: 'DISPONIBLE';
  estacionId: string;
  zonaId: null;
}

export type ResultadoRecogida =
  | { ok: true; vehiculo: VehiculoRecogido }
  | { ok: false; code: ErrorEstacionDestino | 'ROL_NO_AUTORIZADO' | 'NO_ENCONTRADO' | 'PETICION_INVALIDA' };

/** Orden de comprobación (design): usuario inexistente (422) → rol (409) → vehículo inexistente (404) → E2 R8 → E2 R9. */
export function recogerVehiculo(db: Db, vehiculoId: string, usuarioId: string, estacionId: string): ResultadoRecogida {
  const usuario = db.prepare('SELECT rol FROM usuario WHERE id = ?').get(usuarioId) as { rol: Rol } | undefined;
  if (!usuario) return { ok: false, code: 'PETICION_INVALIDA' };
  if (!puedeRecoger(usuario.rol)) return { ok: false, code: 'ROL_NO_AUTORIZADO' };

  const vehiculo = db.prepare('SELECT id FROM vehiculo WHERE id = ?').get(vehiculoId);
  if (!vehiculo) return { ok: false, code: 'NO_ENCONTRADO' };

  return db.transaction((): ResultadoRecogida => {
    const estacion = db.prepare('SELECT capacidad, activa FROM estacion WHERE id = ?').get(estacionId) as
      | { capacidad: number; activa: number }
      | undefined;
    const { n: ocupados } = db.prepare('SELECT COUNT(*) AS n FROM vehiculo WHERE estacion_id = ?').get(estacionId) as {
      n: number;
    };
    const error = validarEstacionDestino({
      estacion: estacion ? { capacidad: estacion.capacidad, activa: estacion.activa === 1 } : null,
      ocupados,
    });
    if (error) return { ok: false, code: error };

    // Vuelve a ocupar un dock de la estación y deja la zona; la batería no se toca (CA2).
    db.prepare("UPDATE vehiculo SET estado = 'DISPONIBLE', estacion_id = ?, zona_id = NULL WHERE id = ?").run(
      estacionId,
      vehiculoId,
    );
    return { ok: true, vehiculo: { id: vehiculoId, estado: 'DISPONIBLE', estacionId, zonaId: null } };
  })();
}
