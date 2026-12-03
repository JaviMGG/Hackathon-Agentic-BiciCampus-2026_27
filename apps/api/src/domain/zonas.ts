// Zonas de devolución libre (CR1 C1). Puro: sin reloj ni base de datos.

export type TipoZona = 'LIBRE' | 'PROHIBIDA';
export type Rol = 'USUARIO' | 'OPERARIO' | 'GESTOR';

export interface Zona {
  id: string;
  nombre: string;
  tipo: TipoZona;
}

/** CR1 C1: solo el GESTOR crea zonas. */
export function puedeCrearZona(rol: Rol): boolean {
  return rol === 'GESTOR';
}

/** Siguiente id `Z-NN` libre (dos dígitos como mínimo): con Z-01..Z-03 devuelve Z-04. Ignora ids con otro formato. */
export function siguienteIdZona(ids: string[]): string {
  const numeros = ids.map((id) => /^Z-(\d+)$/.exec(id)).filter((m) => m !== null).map((m) => Number(m[1]));
  const siguiente = (numeros.length ? Math.max(...numeros) : 0) + 1;
  return `Z-${String(siguiente).padStart(2, '0')}`;
}
