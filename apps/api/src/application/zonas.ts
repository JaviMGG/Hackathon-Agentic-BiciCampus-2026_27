// Casos de uso de zonas (US-10, CR1 C1): alta por el GESTOR y listado.
import { puedeCrearZona, siguienteIdZona, type Rol, type TipoZona, type Zona } from '../domain/zonas.js';
import type { Db } from '../infra/db.js';

export type ResultadoCrearZona =
  | { ok: true; zona: Zona }
  | { ok: false; code: 'ROL_NO_AUTORIZADO' | 'PETICION_INVALIDA' };

/** Zonas ordenadas por id. */
export function listarZonas(db: Db): Zona[] {
  return db.prepare('SELECT id, nombre, tipo FROM zona ORDER BY id').all() as Zona[];
}

/** Orden de comprobación: usuario inexistente (422) → rol (409) → alta. El cuerpo ya llega validado. */
export function crearZona(db: Db, usuarioId: string, peticion: { nombre: string; tipo: TipoZona }): ResultadoCrearZona {
  const usuario = db.prepare('SELECT rol FROM usuario WHERE id = ?').get(usuarioId) as { rol: Rol } | undefined;
  if (!usuario) return { ok: false, code: 'PETICION_INVALIDA' };
  if (!puedeCrearZona(usuario.rol)) return { ok: false, code: 'ROL_NO_AUTORIZADO' };

  // El id se calcula y se inserta en la misma transacción para no repetir Z-NN.
  return db.transaction((): ResultadoCrearZona => {
    const ids = (db.prepare('SELECT id FROM zona').all() as Array<{ id: string }>).map((f) => f.id);
    const zona: Zona = { id: siguienteIdZona(ids), nombre: peticion.nombre, tipo: peticion.tipo };
    db.prepare('INSERT INTO zona (id, nombre, tipo) VALUES (?, ?, ?)').run(zona.id, zona.nombre, zona.tipo);
    return { ok: true, zona };
  })();
}
