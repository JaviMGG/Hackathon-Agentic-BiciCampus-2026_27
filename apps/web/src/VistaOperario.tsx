// Vista del rol OPERARIO: cola de incidencias, tareas, vehículos fuera de estación y procesos.
import { useState, type FormEvent } from 'react';
import {
  api,
  ESTADOS_INCIDENCIA,
  RESPUESTA_INESPERADA,
  type DatosCompletar,
  type Estacion,
  type EstadoIncidencia,
  type Incidencia,
  type Informar,
  type Tarea,
  type UsuarioDemo,
  type Vehiculo,
} from './api';
import { BotonActualizar, EstadoCarga, Etiqueta, Seccion, SelectorEstacion } from './comun';
import { bateria, etiqueta, fechaHora, nombreEstacion } from './formato';
import { useCarga } from './useApi';

interface Props {
  usuario: UsuarioDemo;
  informar: Informar;
}

interface Comun extends Props {
  estaciones: Estacion[] | null;
  version: number;
  refrescar: () => void;
}

export function VistaOperario({ usuario, informar }: Props) {
  const [version, setVersion] = useState(0);
  const refrescar = () => setVersion((v) => v + 1);
  const estaciones = useCarga(api.estaciones, `estaciones-${version}`);
  const comun: Comun = { usuario, informar, estaciones: estaciones.datos, version, refrescar };
  return (
    <>
      <ColaIncidencias {...comun} />
      <Tareas {...comun} />
      <FueraDeEstacion {...comun} />
      <Procesos {...comun} />
    </>
  );
}

// ---------- Cola de incidencias (US-19) y avanzar su estado (US-20, US-21) ----------

// E4 R9: ABIERTA → EN_REPARACION → RESUELTA.
const SIGUIENTE: Partial<Record<EstadoIncidencia, { estado: EstadoIncidencia; texto: string }>> = {
  ABIERTA: { estado: 'EN_REPARACION', texto: 'Pasar a en reparación' },
  EN_REPARACION: { estado: 'RESUELTA', texto: 'Marcar como resuelta' },
};

function ColaIncidencias({ usuario, informar, version, refrescar }: Comun) {
  const [estado, setEstado] = useState<'' | EstadoIncidencia>('');
  const cola = useCarga(() => api.incidencias(usuario.id, estado || undefined), `${estado}-${version}`);

  async function avanzar(i: Incidencia) {
    const siguiente = SIGUIENTE[i.estado];
    if (!siguiente) return;
    const r = await api.cambiarEstadoIncidencia(i.id, usuario.id, siguiente.estado);
    informar(r, (d) => `La incidencia de ${d.incidencia.vehiculoId} pasa a ${etiqueta(d.incidencia.estado).toLowerCase()}.`);
    // TRANSICION_INVALIDA: la lista estaba desfasada; se recarga igual que tras un cambio correcto.
    if (r.ok || r.error.code === 'TRANSICION_INVALIDA') refrescar();
  }

  return (
    <Seccion id="incidencias" titulo="Cola de incidencias" extra={<BotonActualizar onClick={cola.recargar} que="la cola de incidencias" />}>
      <div className="campos">
        <label className="campo">
          <span>Estado</span>
          <select value={estado} onChange={(e) => setEstado(e.target.value as '' | EstadoIncidencia)}>
            <option value="">Todos</option>
            {ESTADOS_INCIDENCIA.map((e) => (
              <option key={e} value={e}>
                {etiqueta(e)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <EstadoCarga carga={cola} />
      {cola.datos?.length === 0 && <p className="nota">No hay incidencias.</p>}
      <ul className="lista">
        {cola.datos?.map((i) => {
          const siguiente = SIGUIENTE[i.estado];
          return (
            <li key={i.id} className="tarjeta">
              <div className="vehiculo-datos">
                <strong>{i.vehiculoId}</strong>
                <span>{etiqueta(i.tipo)}</span>
                <Etiqueta valor={i.gravedad} />
                <Etiqueta valor={i.estado} />
              </div>
              <p>{i.descripcion}</p>
              <p className="nota">
                Reportada por {i.usuarioId} el {fechaHora(i.creadaEn)}
                {i.resueltaEn && <> · resuelta el {fechaHora(i.resueltaEn)}</>}
              </p>
              {siguiente && (
                <button type="button" onClick={() => avanzar(i)} aria-label={`${siguiente.texto}: incidencia de ${i.vehiculoId}`}>
                  {siguiente.texto}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Seccion>
  );
}

// ---------- Tareas (US-26 a US-29, aún sin fusionar) ----------

function Tareas(props: Comun) {
  const { usuario, informar, estaciones, version, refrescar } = props;
  const tareas = useCarga(() => api.tareas(usuario.id), `tareas-${version}`);

  async function tomar(t: Tarea) {
    const r = await api.tomarTarea(t.id, usuario.id);
    informar(r, (d) => `Has tomado la tarea de ${etiqueta(d.tarea.tipo).toLowerCase()} (${lugarTarea(d.tarea, estaciones)}).`);
    // NO_ENCONTRADO: ya no está pendiente (la ha tomado otra persona o se ha cancelado).
    if (r.ok || r.error.code === 'NO_ENCONTRADO') refrescar();
  }

  return (
    <Seccion id="tareas" titulo="Tareas" extra={<BotonActualizar onClick={tareas.recargar} que="las tareas" />}>
      <EstadoCarga carga={tareas} />
      {tareas.error?.code === RESPUESTA_INESPERADA && (
        <p className="nota">Las tareas llegan con US-26 a US-29 (PR #86 a #89), que aún no están en main.</p>
      )}
      {tareas.datos?.length === 0 && <p className="nota">No hay tareas abiertas. Ejecuta el rebalanceo para generarlas.</p>}
      <ul className="lista">
        {tareas.datos?.map((t) => (
          <li key={t.id} className="tarjeta">
            <div className="vehiculo-datos">
              <strong>{etiqueta(t.tipo)}</strong>
              <Etiqueta valor={t.prioridad} />
              <Etiqueta valor={t.estado} />
              <span>{lugarTarea(t, estaciones)}</span>
              {t.cantidad !== null && <span>Cantidad: {t.cantidad}</span>}
            </div>
            <p className="nota">
              Creada el {fechaHora(t.creadaEn)}
              {t.asignadaA && <> · asignada a {t.asignadaA}</>}
            </p>
            {t.estado === 'PENDIENTE' && (
              <button type="button" onClick={() => tomar(t)} aria-label={`Tomar la tarea de ${etiqueta(t.tipo).toLowerCase()} ${lugarTarea(t, estaciones)}`}>
                Tomar
              </button>
            )}
            {t.estado === 'ASIGNADA' && t.asignadaA === usuario.id && <CompletarTarea tarea={t} {...props} />}
          </li>
        ))}
      </ul>
    </Seccion>
  );
}

function lugarTarea(t: Tarea, estaciones: Estacion[] | null): string {
  const partes: string[] = [];
  if (t.estacionId) partes.push(nombreEstacion(estaciones, t.estacionId));
  if (t.vehiculoId) partes.push(t.vehiculoId);
  return partes.join(' · ') || '—';
}

const TEXTO_ESTACION: Record<Tarea['tipo'], string | null> = {
  REPONER: 'Estación de origen',
  RETIRAR: 'Estación de destino',
  RECOGER: 'Estación donde lo dejas',
  RECARGAR: null,
};

function CompletarTarea({ tarea, usuario, informar, estaciones, refrescar }: Comun & { tarea: Tarea }) {
  const [estacionId, setEstacionId] = useState('');
  const [vehiculos, setVehiculos] = useState('');
  const textoEstacion = TEXTO_ESTACION[tarea.tipo];
  const conVehiculos = tarea.tipo === 'REPONER' || tarea.tipo === 'RETIRAR';
  const idCampo = `vehiculos-${tarea.id}`;

  async function completar(e: FormEvent) {
    e.preventDefault();
    const vehiculoIds = vehiculos.split(/[\s,;]+/).filter(Boolean);
    // Cuerpo según el tipo (CR2 W8): REPONER { origenId, vehiculoIds }, RETIRAR { destinoId, vehiculoIds },
    // RECOGER { estacionId }, RECARGAR sin datos.
    const datos: DatosCompletar =
      tarea.tipo === 'REPONER'
        ? { origenId: estacionId, vehiculoIds }
        : tarea.tipo === 'RETIRAR'
          ? { destinoId: estacionId, vehiculoIds }
          : tarea.tipo === 'RECOGER'
            ? { estacionId }
            : {};
    const r = await api.completarTarea(tarea.id, usuario.id, datos);
    informar(r, (d) => `Tarea de ${etiqueta(d.tarea.tipo).toLowerCase()} completada.`);
    if (r.ok) refrescar();
  }

  return (
    <form className="formulario" onSubmit={completar}>
      <div className="campos">
        {textoEstacion && (
          <SelectorEstacion
            texto={textoEstacion}
            estaciones={estaciones}
            valor={estacionId}
            onChange={setEstacionId}
            excluir={tarea.tipo === 'RECOGER' ? null : tarea.estacionId}
          />
        )}
        {conVehiculos && (
          <label className="campo" htmlFor={idCampo}>
            <span>Vehículos que mueves</span>
            <input
              id={idCampo}
              placeholder="B-001, B-002"
              value={vehiculos}
              onChange={(e) => setVehiculos(e.target.value)}
              aria-describedby={`ayuda-${idCampo}`}
            />
          </label>
        )}
      </div>
      {conVehiculos && (
        <p id={`ayuda-${idCampo}`} className="nota">
          Ids separados por comas.
        </p>
      )}
      <button type="submit">Completar tarea</button>
    </form>
  );
}

// ---------- Vehículos fuera de estación: recoger (US-11) ----------

function FueraDeEstacion(props: Comun) {
  const fuera = useCarga(() => api.vehiculos({ estado: 'FUERA_DE_ESTACION' }), `fuera-${props.version}`);
  return (
    <Seccion id="fuera" titulo="Vehículos fuera de estación" extra={<BotonActualizar onClick={fuera.recargar} que="los vehículos fuera de estación" />}>
      <EstadoCarga carga={fuera} />
      {fuera.datos?.length === 0 && <p className="nota">No hay vehículos fuera de estación.</p>}
      <ul className="lista">
        {fuera.datos?.map((v) => (
          <li key={v.id} className="tarjeta">
            <Recoger vehiculo={v} {...props} />
          </li>
        ))}
      </ul>
    </Seccion>
  );
}

function Recoger({ vehiculo, usuario, informar, estaciones, refrescar }: Comun & { vehiculo: Vehiculo }) {
  const [estacionId, setEstacionId] = useState('');

  async function recoger(e: FormEvent) {
    e.preventDefault();
    const r = await api.recoger(vehiculo.id, usuario.id, estacionId);
    informar(r, (d) => `${d.id} recogido y aparcado en ${nombreEstacion(estaciones, d.estacionId)}.`);
    if (r.ok) refrescar();
  }

  return (
    <form className="formulario" onSubmit={recoger}>
      <div className="vehiculo-datos">
        <strong>{vehiculo.id}</strong>
        <span>{etiqueta(vehiculo.tipo)}</span>
        {vehiculo.tipo === 'PATINETE' && <span>Batería {bateria(vehiculo.bateria)}</span>}
        {vehiculo.zonaId && <span>Zona {vehiculo.zonaId}</span>}
      </div>
      <div className="campos">
        <SelectorEstacion texto={`Estación donde dejas ${vehiculo.id}`} estaciones={estaciones} valor={estacionId} onChange={setEstacionId} />
      </div>
      <button type="submit">Recoger</button>
    </form>
  );
}

// ---------- Procesos: rebalanceo (US-23) y mantenimiento (US-8) ----------

function Procesos({ informar, refrescar }: Comun) {
  async function rebalanceo() {
    const r = await api.rebalanceo();
    informar(r, (d) =>
      d.ejecutado
        ? `Rebalanceo ejecutado: ${d.creadas} tareas creadas y ${d.canceladas} canceladas.`
        : 'El rebalanceo no se ha ejecutado: está fuera del horario de servicio.',
    );
    if (r.ok) refrescar();
  }

  async function mantenimiento() {
    const r = await api.mantenimiento();
    informar(
      r,
      (d) => `Mantenimiento ejecutado: ${d.reservasCaducadas} reservas caducadas y ${d.prestamosExcedidos} préstamos marcados como excedidos.`,
    );
    if (r.ok) refrescar();
  }

  return (
    <Seccion id="procesos" titulo="Procesos">
      <div className="botones">
        <button type="button" onClick={rebalanceo}>
          Ejecutar rebalanceo
        </button>
        <button type="button" onClick={mantenimiento}>
          Ejecutar mantenimiento
        </button>
      </div>
    </Seccion>
  );
}
