// Piezas de interfaz compartidas por las vistas.
import type { ReactNode } from 'react';
import { pista, type ErrorApi, type Estacion } from './api';
import { etiqueta } from './formato';

export function Seccion({ id, titulo, children, extra }: { id: string; titulo: string; children: ReactNode; extra?: ReactNode }) {
  return (
    <section className="seccion" aria-labelledby={`t-${id}`}>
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

/** Estado de una carga: «Cargando…» la primera vez o el error en una zona role="alert". */
export function EstadoCarga({ carga }: { carga: { cargando: boolean; error: ErrorApi | null; datos: unknown } }) {
  if (carga.error)
    return (
      <p className="aviso aviso-error" role="alert">
        <MensajeError error={carga.error} />
      </p>
    );
  if (carga.cargando && carga.datos === null) return <p className="nota">Cargando…</p>;
  return null;
}

export function Etiqueta({ valor, tono }: { valor: string; tono?: string }) {
  return <span className={`etiqueta etiqueta-${tono ?? valor.toLowerCase()}`}>{etiqueta(valor)}</span>;
}

export function BotonActualizar({ onClick, que }: { onClick: () => void; que: string }) {
  return (
    <button type="button" className="boton-secundario boton-pequeno" onClick={onClick} aria-label={`Actualizar ${que}`}>
      Actualizar
    </button>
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
