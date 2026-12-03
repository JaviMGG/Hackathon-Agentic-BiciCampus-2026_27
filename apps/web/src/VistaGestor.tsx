// Vista del rol GESTOR: panel de indicadores de la flota (US-22).
import type { CSSProperties } from 'react';
import { api, type UsuarioDemo } from './api';
import { BotonActualizar, EstadoCarga, Seccion } from './comun';
import { euros, nombreEstacion, porcentaje } from './formato';
import { useCarga } from './useApi';

export function VistaGestor({ usuario }: { usuario: UsuarioDemo }) {
  const panel = useCarga(() => api.panel(usuario.id), `panel-${usuario.id}`);
  const estaciones = useCarga(api.estaciones, 'estaciones');
  const p = panel.datos;
  const maxSalidas = p ? Math.max(1, ...p.topEstaciones.map((t) => t.salidas)) : 1;
  const parados = p ? Math.max(0, p.flotaOperativa - p.disponibles) : 0;

  return (
    <div className="tablero tablero-gestor">
      <Seccion id="panel" titulo="Panel de flota" extra={<BotonActualizar onClick={panel.recargar} que="el panel" />}>
        <EstadoCarga carga={panel} />
        {p && (
          <>
            <div className="tablero-flota">
            <dl className="kpis">
              <div className="kpi kpi-disponibilidad">
                <dt>Disponibilidad</dt>
                <dd>
                  {porcentaje(p.disponibilidadPct)}
                  <span className="detalle">
                    {p.disponibles} de {p.flotaOperativa} vehículos operativos
                  </span>
                </dd>
                {/* Un punto por vehículo operativo: lleno si está disponible. */}
                <div
                  className="flota"
                  role="img"
                  aria-label={`${p.disponibles} vehículos disponibles y ${parados} no disponibles de ${p.flotaOperativa} operativos`}
                >
                  {Array.from({ length: p.flotaOperativa }, (_, i) => (
                    <span key={i} className={i < p.disponibles ? 'unidad unidad-disponible' : 'unidad'} style={{ '--i': i } as CSSProperties} />
                  ))}
                </div>
              </div>
            </dl>
            {/* Marcador: las cifras del día como el panel de vueltas del velódromo. */}
            <dl className="marcador">
              <div className="kpi">
                <dt>Viajes hoy</dt>
                <dd>{p.viajesHoy}</dd>
              </div>
              <div className="kpi">
                <dt>Ingresos hoy</dt>
                <dd>{euros(p.ingresosHoyCent)}</dd>
              </div>
              <div className="kpi">
                <dt>Incidencias abiertas</dt>
                <dd>
                  {p.incidenciasAbiertas.total}
                  <span className="detalle">
                    {p.incidenciasAbiertas.grave} graves · {p.incidenciasAbiertas.leve} leves
                  </span>
                </dd>
                {p.incidenciasAbiertas.total > 0 && (
                  <div className="reparto" aria-hidden="true">
                    <span className="reparto-grave" style={{ flexGrow: p.incidenciasAbiertas.grave }} />
                    <span className="reparto-leve" style={{ flexGrow: p.incidenciasAbiertas.leve }} />
                  </div>
                )}
              </div>
              <div className="kpi">
                <dt>Tareas abiertas</dt>
                <dd>{p.tareasAbiertas}</dd>
              </div>
              <div className="kpi">
                <dt>Tiempo medio de resolución</dt>
                <dd className={p.tiempoMedioResolucionMin === null ? 'sin-dato' : undefined}>
                  {p.tiempoMedioResolucionMin === null ? '—' : `${p.tiempoMedioResolucionMin} min`}
                </dd>
              </div>
            </dl>
            </div>
            <h3>Estaciones con más salidas (últimos 7 días)</h3>
            {p.topEstaciones.length === 0 ? (
              <p className="nota">No hay salidas en los últimos 7 días.</p>
            ) : (
              <ol className="ranking">
                {p.topEstaciones.map((t, n) => (
                  <li key={t.estacionId} style={{ '--i': n } as CSSProperties}>
                    <span className="ranking-texto">
                      {nombreEstacion(estaciones.datos, t.estacionId)}: {t.salidas} {t.salidas === 1 ? 'salida' : 'salidas'}
                    </span>
                    <span className="ranking-barra" aria-hidden="true">
                      <span style={{ width: `${(t.salidas / maxSalidas) * 100}%` }} />
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </>
        )}
      </Seccion>
    </div>
  );
}
