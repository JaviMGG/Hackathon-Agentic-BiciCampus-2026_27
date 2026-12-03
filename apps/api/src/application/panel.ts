// Caso de uso: consultar el panel de flota (US-22, E4.Panel y CR2 W11). Solo lectura.
import type { Rol } from '../domain/incidencias.js';
import { calcularPanel, puedeVerPanel, type DatosPanel, type Panel } from '../domain/panel.js';
import type { Db } from '../infra/db.js';

export type ResultadoPanel = { ok: true; panel: Panel } | { ok: false; code: 'ROL_NO_AUTORIZADO' | 'PETICION_INVALIDA' };

export function consultarPanel(db: Db, usuarioId: string, now: Date): ResultadoPanel {
  const usuario = db.prepare('SELECT rol FROM usuario WHERE id = ?').get(usuarioId) as { rol: Rol } | undefined;
  if (!usuario) return { ok: false, code: 'PETICION_INVALIDA' };
  if (!puedeVerPanel(usuario.rol)) return { ok: false, code: 'ROL_NO_AUTORIZADO' };

  const datos: DatosPanel = {
    vehiculos: db.prepare('SELECT estado FROM vehiculo').all() as DatosPanel['vehiculos'],
    prestamos: db
      .prepare(
        `SELECT estado, estacion_origen_id AS estacionOrigenId, inicio, fin,
                importe_cent AS importeCent, recargo_cent AS recargoCent
         FROM prestamo`,
      )
      .all() as DatosPanel['prestamos'],
    incidencias: db.prepare('SELECT estado, gravedad FROM incidencia').all() as DatosPanel['incidencias'],
    tareas: db
      .prepare('SELECT estado, creada_en AS creadaEn, hecha_en AS hechaEn FROM tarea')
      .all() as DatosPanel['tareas'],
  };
  return { ok: true, panel: calcularPanel(datos, now) };
}
