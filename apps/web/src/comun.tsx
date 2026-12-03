// Piezas de interfaz compartidas por las vistas.
import type { CSSProperties, ReactNode } from 'react';
import { pista, type ErrorApi, type Estacion } from './api';
import { etiqueta } from './formato';
import { Icono, IconoBici, IconoDock, IconoPatinete, Imperdible } from './iconos';

export function Seccion({
  id,
  titulo,
  children,
  extra,
  clase,
}: {
  id: string;
  titulo: string;
  children: ReactNode;
  extra?: ReactNode;
  clase?: string;
}) {
  return (
    <section className={`seccion seccion-${id} ${clase ?? ''}`} aria-labelledby={`t-${id}`}>
      <div className="seccion-cabecera">
        <h2 id={`t-${id}`}>{titulo}</h2>
        {extra}
      </div>
      {children}
    </section>
  );
}

/** Mensaje de error de la API: message, code y, si la hay, una pista según el code. */
export function MensajeError({ error }: { error: ErrorApi }) {
  const ayuda = pista(error.code);
  return (
    <>
      {error.message} <code className="codigo">{error.code}</code>
      {ayuda && <span className="pista"> {ayuda}</span>}
    </>
  );
}

/** Estado de una carga: esqueleto la primera vez o el error en una zona role="alert". */
export function EstadoCarga({ carga }: { carga: { cargando: boolean; error: ErrorApi | null; datos: unknown } }) {
  if (carga.error)
    return (
      <p className="aviso aviso-error aviso-en-linea" role="alert">
        <Icono nombre="alerta" />
        <span>
          <MensajeError error={carga.error} />
        </span>
      </p>
    );
  if (carga.cargando && carga.datos === null)
    return (
      <p className="nota cargando">
        <span className="cargando-barra" aria-hidden="true" />
        Cargando…
      </p>
    );
  return null;
}

// Cada valor de la API tiene un tono: el color acompaña al texto y a la forma de la marca, nunca va solo.
const TONOS: Record<string, 'ok' | 'aviso' | 'mal' | 'info' | 'neutro'> = {
  NORMAL: 'ok',
  VACIA: 'aviso',
  LLENA: 'mal',
  DISPONIBLE: 'ok',
  RESERVADO: 'info',
  EN_USO: 'info',
  AVERIADO: 'mal',
  FUERA_DE_ESTACION: 'aviso',
  GRAVE: 'mal',
  LEVE: 'aviso',
  ABIERTA: 'mal',
  EN_REPARACION: 'aviso',
  RESUELTA: 'ok',
  ALTA: 'mal',
  MEDIA: 'aviso',
  BAJA: 'neutro',
  PENDIENTE: 'neutro',
  ASIGNADA: 'info',
  HECHA: 'ok',
  CANCELADA: 'neutro',
};

export function Etiqueta({ valor, tono }: { valor: string; tono?: string }) {
  return <span className={`etiqueta tono-${tono ?? TONOS[valor] ?? 'neutro'}`}>{etiqueta(valor)}</span>;
}

export function BotonActualizar({ onClick, que }: { onClick: () => void; que: string }) {
  return (
    <button type="button" className="boton-secundario boton-pequeno boton-actualizar" onClick={onClick} aria-label={`Actualizar ${que}`}>
      <Icono nombre="actualizar" />
      Actualizar
    </button>
  );
}

/** Dorsal de carrera: el código de un vehículo o de un préstamo. El grande es de papel, con cuatro imperdibles. */
export function Dorsal({ texto, grande, clase }: { texto: string; grande?: boolean; clase?: string }) {
  if (!grande) return <span className={`dorsal ${clase ?? ''}`}>{texto}</span>;
  return (
    <span className={`dorsal dorsal-grande ${clase ?? ''}`}>
      <Imperdible clase="imperdible imperdible-1" />
      <Imperdible clase="imperdible imperdible-2" />
      <Imperdible clase="imperdible imperdible-3" />
      <Imperdible clase="imperdible imperdible-4" />
      <span className="dorsal-marca" aria-hidden="true">
        BiciCampus
      </span>
      <span className="dorsal-numero">{texto}</span>
    </span>
  );
}

export function DibujoVehiculo({ tipo, clase }: { tipo: string; clase?: string }) {
  return tipo === 'PATINETE' ? <IconoPatinete clase={clase} /> : <IconoBici clase={clase} />;
}

/** Calle de docks de una estación: bicis, patinetes y docks libres, uno a uno. Ruedan hasta su sitio al aparecer. */
export function CalleDocks({
  bicis,
  patinetes,
  libres,
  nombre,
  escala,
}: {
  bicis: number;
  patinetes: number;
  libres: number;
  nombre: string;
  /** Plazas de la calle más larga: todas las calles comparten escala y se comparan a simple vista. */
  escala?: number;
}) {
  const plazas: Array<{ clave: string; tipo: 'bici' | 'patinete' | 'libre' }> = [
    ...Array.from({ length: bicis }, (_, i) => ({ clave: `b${i}`, tipo: 'bici' as const })),
    ...Array.from({ length: patinetes }, (_, i) => ({ clave: `p${i}`, tipo: 'patinete' as const })),
    ...Array.from({ length: libres }, (_, i) => ({ clave: `l${i}`, tipo: 'libre' as const })),
  ];
  return (
    <div
      className="calle"
      role="img"
      aria-label={`${nombre}: ${bicis} bicis, ${patinetes} patinetes y ${libres} docks libres`}
      style={{ '--capacidad': Math.max(1, escala ?? 0, plazas.length) } as CSSProperties}
    >
      {plazas.map((p, i) => (
        <span key={p.clave} className={`plaza plaza-${p.tipo}`} style={{ '--i': i } as CSSProperties}>
          {p.tipo === 'bici' && <IconoBici />}
          {p.tipo === 'patinete' && <IconoPatinete />}
          {p.tipo === 'libre' && <IconoDock />}
        </span>
      ))}
    </div>
  );
}

/** Batería de un patinete: medidor y porcentaje en texto. */
export function Bateria({ pct }: { pct: number | null }) {
  if (pct === null) return null;
  const nivel = pct < 20 ? 'mal' : pct < 50 ? 'aviso' : 'ok';
  return (
    <span className={`bateria tono-${nivel}`}>
      <span className="bateria-pila" aria-hidden="true">
        <span style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      </span>
      Batería {pct} %
    </span>
  );
}

/** Desplegable de estaciones activas, con sus docks libres (para devolver, recoger o completar tareas). */
export function SelectorEstacion({
  texto,
  estaciones,
  valor,
  onChange,
  excluir,
}: {
  texto: string;
  estaciones: Estacion[] | null;
  valor: string;
  onChange: (id: string) => void;
  excluir?: string | null;
}) {
  return (
    <label className="campo">
      <span>{texto}</span>
      <select required value={valor} onChange={(e) => onChange(e.target.value)}>
        <option value="">Elige una estación</option>
        {estaciones
          ?.filter((e) => e.id !== excluir)
          .map((e) => (
            <option key={e.id} value={e.id}>
              {e.nombre} ({e.docksLibres} docks libres)
            </option>
          ))}
      </select>
    </label>
  );
}
