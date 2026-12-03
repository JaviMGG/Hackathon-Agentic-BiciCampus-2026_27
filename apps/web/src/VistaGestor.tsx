// Vista del rol GESTOR: panel de indicadores de la flota (US-22).
import { api, type UsuarioDemo } from './api';
import { BotonActualizar, EstadoCarga, Seccion } from './comun';
import { euros, nombreEstacion, porcentaje } from './formato';
import { useCarga } from './useApi';

export function VistaGestor({ usuario }: { usuario: UsuarioDemo }) {
  const panel = useCarga(() => api.panel(usuario.id), `panel-${usuario.id}`);
  const estaciones = useCarga(api.estaciones, 'estaciones');
  const p = panel.datos;

  return (
    <Seccion id="panel" titulo="Panel de flota" extra={<BotonActualizar onClick={panel.recargar} que="el panel" />}>
      <EstadoCarga carga={panel} />
      {p && (
        <>
          <dl className="kpis">
            <div>
              <dt>Disponibilidad</dt>
              <dd>
                {porcentaje(p.disponibilidadPct)}
                <span className="detalle">
                  {p.disponibles} de {p.flotaOperativa} vehículos operativos
                </span>
              </dd>
            </div>
            <div>
              <dt>Viajes hoy</dt>
              <dd>{p.viajesHoy}</dd>
            </div>
            <div>
              <dt>Ingresos hoy</dt>
              <dd>{euros(p.ingresosHoyCent)}</dd>
            </div>
            <div>
              <dt>Incidencias abiertas</dt>
              <dd>
                {p.incidenciasAbiertas.total}
                <span className="detalle">
                  {p.incidenciasAbiertas.grave} graves · {p.incidenciasAbiertas.leve} leves
                </span>
              </dd>
            </div>
            <div>
              <dt>Tareas abiertas</dt>
              <dd>{p.tareasAbiertas}</dd>
            </div>
            <div>
              <dt>Tiempo medio de resolución</dt>
              <dd>{p.tiempoMedioResolucionMin === null ? '—' : `${p.tiempoMedioResolucionMin} min`}</dd>
            </div>
          </dl>
          <h3>Estaciones con más salidas (últimos 7 días)</h3>
          {p.topEstaciones.length === 0 ? (
            <p className="nota">No hay salidas en los últimos 7 días.</p>
          ) : (
            <ol className="ranking">
              {p.topEstaciones.map((t) => (
                <li key={t.estacionId}>
                  {nombreEstacion(estaciones.datos, t.estacionId)}: {t.salidas} {t.salidas === 1 ? 'salida' : 'salidas'}
                </li>
              ))}
            </ol>
          )}
        </>
      )}
    </Seccion>
  );
}
