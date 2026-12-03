// Vista del rol USUARIO: estaciones, búsqueda, reservar/desbloquear/devolver, mi cuenta, bono e incidencias.
import { useState, type CSSProperties, type FormEvent } from 'react';
import {
  api,
  TIPOS_INCIDENCIA,
  type Estacion,
  type FiltrosVehiculos,
  type Informar,
  type Prestamo,
  type PrestamoDevuelto,
  type Reserva,
  type TipoBono,
  type TipoIncidencia,
  type TipoVehiculo,
  type UsuarioDemo,
  type Vehiculo,
  type VehiculoFicha,
} from './api';
import { Bateria, BotonActualizar, CalleDocks, DibujoVehiculo, Dorsal, EstadoCarga, Etiqueta, Seccion, SelectorEstacion } from './comun';
import { Icono, IconoBici, IconoDock } from './iconos';
import { bateria, dia, etiqueta, euros, fechaHora, hoyMadrid, nombreEstacion } from './formato';
import { useCarga, useGuardado, type Carga } from './useApi';

type VehiculoAccion = Pick<VehiculoFicha, 'id' | 'tipo'>;

// No hay endpoint para listar mis préstamos: el préstamo y la reserva se guardan al crearlos.
interface PrestamoGuardado {
  prestamo: Prestamo;
  tipo: TipoVehiculo;
}
interface ReservaGuardada {
  reserva: Reserva;
  tipo: TipoVehiculo;
}

interface Acciones {
  reservar: (v: VehiculoAccion) => void;
  desbloquear: (v: VehiculoAccion) => void;
  reportar: (v: VehiculoAccion) => void;
}

interface Props {
  usuario: UsuarioDemo;
  informar: Informar;
}

export function VistaUsuario({ usuario, informar }: Props) {
  // Cada acción que mueve vehículos sube la versión y las listas se vuelven a cargar.
  const [version, setVersion] = useState(0);
  const refrescar = () => setVersion((v) => v + 1);
  const estaciones = useCarga(api.estaciones, `estaciones-${version}`);
  const [prestamo, setPrestamo] = useGuardado<PrestamoGuardado | null>(`bicicampus.prestamo.${usuario.id}`, null);
  const [reserva, setReserva] = useGuardado<ReservaGuardada | null>(`bicicampus.reserva.${usuario.id}`, null);
  const [vehiculoIncidencia, setVehiculoIncidencia] = useState('');

  const acciones: Acciones = {
    async reservar(v) {
      const r = await api.reservar(v.id, usuario.id);
      informar(r, (d) => `Has reservado ${d.vehiculoId} hasta el ${fechaHora(d.expiraEn)}.`);
      if (r.ok) {
        setReserva({ reserva: r.datos, tipo: v.tipo });
        refrescar();
      }
    },
    async desbloquear(v) {
      const r = await api.desbloquear(v.id, usuario.id);
      informar(r, (d) => `Préstamo ${d.prestamo.codigo} iniciado con ${d.prestamo.vehiculoId}.`);
      if (r.ok) {
        setPrestamo({ prestamo: r.datos.prestamo, tipo: v.tipo });
        if (reserva?.reserva.vehiculoId === v.id) setReserva(null);
        refrescar();
      }
    },
    reportar(v) {
      setVehiculoIncidencia(v.id);
      document.getElementById('incidencia-vehiculo')?.focus();
    },
  };

  return (
    <div className="tablero tablero-usuario">
      <MiPrestamo
        usuario={usuario}
        informar={informar}
        prestamo={prestamo}
        olvidarPrestamo={() => setPrestamo(null)}
        reserva={reserva}
        olvidarReserva={() => setReserva(null)}
        estaciones={estaciones.datos}
        acciones={acciones}
        refrescar={refrescar}
      />
      <Estaciones estaciones={estaciones} acciones={acciones} version={version} />
      <Busqueda estaciones={estaciones.datos} acciones={acciones} version={version} />
      <ReportarIncidencia
        usuario={usuario}
        informar={informar}
        vehiculoId={vehiculoIncidencia}
        setVehiculoId={setVehiculoIncidencia}
        refrescar={refrescar}
      />
      <MiCuenta usuario={usuario} informar={informar} version={version} />
    </div>
  );
}

// ---------- Mi préstamo: reserva activa, préstamo en curso y devolución ----------

function MiPrestamo({
  usuario,
  informar,
  prestamo,
  olvidarPrestamo,
  reserva,
  olvidarReserva,
  estaciones,
  acciones,
  refrescar,
}: Props & {
  prestamo: PrestamoGuardado | null;
  olvidarPrestamo: () => void;
  reserva: ReservaGuardada | null;
  olvidarReserva: () => void;
  estaciones: Estacion[] | null;
  acciones: Acciones;
  refrescar: () => void;
}) {
  const zonas = useCarga(api.zonas, 'zonas');
  const [donde, setDonde] = useState<'estacion' | 'zona'>('estacion');
  const [estacionId, setEstacionId] = useState('');
  const [zonaId, setZonaId] = useState('');
  const esPatinete = prestamo?.tipo === 'PATINETE';
  const enZona = esPatinete && donde === 'zona';

  async function devolver(e: FormEvent) {
    e.preventDefault();
    if (!prestamo) return;
    const { codigo, id } = prestamo.prestamo;
    const r = await api.devolver(id, usuario.id, enZona ? { zonaId } : { estacionId });
    informar(r, (d) => textoDevolucion(codigo, d.prestamo, estaciones));
    if (r.ok) {
      olvidarPrestamo();
      refrescar();
    } else if (r.error.code === 'NO_ENCONTRADO' && !enZona) {
      // ADR-011: el préstamo ya no está en curso. (En zona, NO_ENCONTRADO también puede ser la zona.)
      olvidarPrestamo();
    }
  }

  return (
    <Seccion id="prestamo" titulo="Mi préstamo">
      {reserva && (
        <div className="tarjeta tarjeta-reserva">
          <div className="billete">
            <DibujoVehiculo tipo={reserva.tipo} clase="billete-dibujo" />
            <Dorsal texto={reserva.reserva.vehiculoId} grande />
            <span className="etiqueta tono-info">Reserva activa</span>
          </div>
          <p>
            Reserva activa de <strong>{reserva.reserva.vehiculoId}</strong> hasta el {fechaHora(reserva.reserva.expiraEn)}.
          </p>
          <div className="botones">
            <button type="button" onClick={() => acciones.desbloquear({ id: reserva.reserva.vehiculoId, tipo: reserva.tipo })}>
              Desbloquear {reserva.reserva.vehiculoId}
            </button>
            <button type="button" className="boton-secundario" onClick={olvidarReserva}>
              Quitar de la vista
            </button>
          </div>
        </div>
      )}

      {!prestamo && (
        <div className="vacio">
          <span className="vacio-dibujo" aria-hidden="true">
            <IconoDock />
            <IconoBici />
            <IconoDock />
          </span>
          <p className="nota">No tienes ningún préstamo en curso. Desbloquea un vehículo desde una estación o la búsqueda.</p>
        </div>
      )}

      {prestamo && (
        <form className="tarjeta formulario tarjeta-prestamo" onSubmit={devolver}>
          <div className="en-ruta" aria-hidden="true">
            <span className="en-ruta-carretera" />
            <DibujoVehiculo tipo={prestamo.tipo} clase="en-ruta-vehiculo" />
          </div>
          <div className="billete">
            <Dorsal texto={prestamo.prestamo.codigo} grande />
            <span className="etiqueta tono-info">En curso</span>
          </div>
          <p>
            Préstamo <strong>{prestamo.prestamo.codigo}</strong> con {etiqueta(prestamo.tipo).toLowerCase()}{' '}
            <strong>{prestamo.prestamo.vehiculoId}</strong>, desde el {fechaHora(prestamo.prestamo.inicio)}
            {prestamo.prestamo.estacionOrigenId && <> en {nombreEstacion(estaciones, prestamo.prestamo.estacionOrigenId)}</>}.
          </p>

          {esPatinete && (
            <fieldset className="opciones">
              <legend>¿Dónde lo devuelves?</legend>
              <label>
                <input type="radio" name="donde" checked={donde === 'estacion'} onChange={() => setDonde('estacion')} /> En una estación
              </label>
              <label>
                <input type="radio" name="donde" checked={donde === 'zona'} onChange={() => setDonde('zona')} /> En una zona libre
              </label>
            </fieldset>
          )}

          <div className="campos">
            {enZona ? (
              <label className="campo">
                <span>Zona</span>
                <select required value={zonaId} onChange={(e) => setZonaId(e.target.value)}>
                  <option value="">Elige una zona</option>
                  {zonas.datos?.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.nombre} ({etiqueta(z.tipo).toLowerCase()})
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <SelectorEstacion texto="Estación" estaciones={estaciones} valor={estacionId} onChange={setEstacionId} />
            )}
          </div>
          {enZona && <EstadoCarga carga={zonas} />}
          <div className="botones">
            <button type="submit" className="boton-principal">
              Devolver
            </button>
            <button type="button" className="boton-secundario" onClick={olvidarPrestamo}>
              Quitar de la vista
            </button>
          </div>
        </form>
      )}
    </Seccion>
  );
}

function textoDevolucion(codigo: string, p: PrestamoDevuelto, estaciones: Estacion[] | null): string {
  const lugar = p.zonaDestinoId ? `la zona ${p.zonaDestinoId}` : nombreEstacion(estaciones, p.estacionDestinoId ?? null);
  let texto = `Préstamo ${codigo} devuelto en ${lugar}: ${p.minutos} min${p.excedido ? ', excedido (más de 4 h)' : ''}.`;
  if (p.totalCent !== undefined) {
    texto += ` Importe ${euros(p.importeCent ?? 0)}, recargo ${euros(p.recargoCent ?? 0)}, total ${euros(p.totalCent)}`;
    texto += p.bonoAplicado ? ` (con ${etiqueta(p.bonoAplicado).toLowerCase()}).` : '.';
  }
  return texto;
}

// ---------- Estaciones (US-1) y su ficha (US-2) ----------

function Estaciones({ estaciones, acciones, version }: { estaciones: Carga<Estacion[]>; acciones: Acciones; version: number }) {
  const [abierta, setAbierta] = useState<string | null>(null);
  const escala = Math.max(0, ...(estaciones.datos ?? []).map((e) => e.bicisDisponibles + e.patinetesDisponibles + e.docksLibres));
  return (
    <Seccion id="estaciones" titulo="Estaciones" extra={<BotonActualizar onClick={estaciones.recargar} que="estaciones" />}>
      <EstadoCarga carga={estaciones} />
      <ul className="lista calles">
        {estaciones.datos?.map((e, n) => (
          <li key={e.id} className={`estacion ${abierta === e.id ? 'estacion-abierta' : ''}`} style={{ '--e': n } as CSSProperties}>
            <div className="estacion-nombre">
              <h3>{e.nombre}</h3>
              {e.semaforo !== 'NORMAL' && <Etiqueta valor={e.semaforo} />}
            </div>
            <CalleDocks
              bicis={e.bicisDisponibles}
              patinetes={e.patinetesDisponibles}
              libres={e.docksLibres}
              nombre={e.nombre}
              escala={escala}
            />
            <dl className="cifras">
              <div className="cifra-bici">
                <dt>Bicis</dt>
                <dd>{e.bicisDisponibles}</dd>
              </div>
              <div className="cifra-patinete">
                <dt>Patinetes</dt>
                <dd>{e.patinetesDisponibles}</dd>
              </div>
              <div className="cifra-libre">
                <dt>Docks libres</dt>
                <dd>{e.docksLibres}</dd>
              </div>
            </dl>
            <button
              type="button"
              className="boton-secundario boton-desplegar"
              aria-expanded={abierta === e.id}
              aria-controls={`ficha-${e.id}`}
              onClick={() => setAbierta(abierta === e.id ? null : e.id)}
            >
              {abierta === e.id ? 'Ocultar vehículos' : 'Ver vehículos'}
              <span className="solo-lector"> de {e.nombre}</span>
              <Icono nombre="flecha" clase="flecha-desplegar" />
            </button>
            {abierta === e.id && (
              <div id={`ficha-${e.id}`} className="ficha">
                <Ficha estacionId={e.id} acciones={acciones} version={version} />
              </div>
            )}
          </li>
        ))}
      </ul>
    </Seccion>
  );
}

function Ficha({ estacionId, acciones, version }: { estacionId: string; acciones: Acciones; version: number }) {
  const ficha = useCarga(() => api.ficha(estacionId), `${estacionId}-${version}`);
  return (
    <>
      <EstadoCarga carga={ficha} />
      {ficha.datos && (
        <>
          <p className="nota">
            Capacidad: {ficha.datos.capacidad} docks · {ficha.datos.vehiculos.length} vehículos presentes
          </p>
          <ListaVehiculos vehiculos={ficha.datos.vehiculos} acciones={acciones} />
        </>
      )}
    </>
  );
}

function ListaVehiculos({
  vehiculos,
  acciones,
  ubicacion,
}: {
  vehiculos: Array<VehiculoFicha | Vehiculo>;
  acciones: Acciones;
  ubicacion?: (v: Vehiculo) => string;
}) {
  if (vehiculos.length === 0) return <p className="nota">No hay vehículos.</p>;
  return (
    <ul className="vehiculos">
      {vehiculos.map((v) => (
        <li key={v.id} className={`vehiculo vehiculo-${v.tipo.toLowerCase()}`}>
          <DibujoVehiculo tipo={v.tipo} clase="vehiculo-dibujo" />
          <div className="vehiculo-datos">
            <Dorsal texto={v.id} />
            <span>{etiqueta(v.tipo)}</span>
            <Etiqueta valor={v.estado} />
            {v.tipo === 'PATINETE' && (v.bateria === null ? <span>Batería {bateria(v.bateria)}</span> : <Bateria pct={v.bateria} />)}
            {v.marca && <span className="marca-vehiculo">{v.marca}</span>}
            {ubicacion && 'estacionId' in v && <span className="ubicacion">{ubicacion(v)}</span>}
          </div>
          <div className="botones">
            <button type="button" className="boton-principal" onClick={() => acciones.desbloquear(v)} aria-label={`Desbloquear ${v.id}`}>
              Desbloquear
            </button>
            <button type="button" className="boton-secundario" onClick={() => acciones.reservar(v)} aria-label={`Reservar ${v.id}`}>
              Reservar
            </button>
            <button
              type="button"
              className="boton-terciario"
              onClick={() => acciones.reportar(v)}
              aria-label={`Reportar una incidencia de ${v.id}`}
            >
              Reportar incidencia
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}

// ---------- Búsqueda de vehículos (US-3) ----------

function Busqueda({ estaciones, acciones, version }: { estaciones: Estacion[] | null; acciones: Acciones; version: number }) {
  const [tipo, setTipo] = useState<'' | TipoVehiculo>('');
  const [bateriaMin, setBateriaMin] = useState('');
  const [estacionId, setEstacionId] = useState('');
  const [soloDisponibles, setSoloDisponibles] = useState(true);
  const [busqueda, setBusqueda] = useState<{ filtros: FiltrosVehiculos; n: number } | null>(null);

  function buscar(e: FormEvent) {
    e.preventDefault();
    const filtros: FiltrosVehiculos = {
      tipo: tipo || undefined,
      bateriaMin: bateriaMin === '' ? undefined : Number(bateriaMin),
      estacionId: estacionId || undefined,
      soloDisponibles: soloDisponibles || undefined,
    };
    setBusqueda({ filtros, n: (busqueda?.n ?? 0) + 1 });
  }

  return (
    <Seccion id="busqueda" titulo="Buscar vehículos">
      <form className="formulario" onSubmit={buscar}>
        <div className="campos">
          <label className="campo">
            <span>Tipo</span>
            <select value={tipo} onChange={(e) => setTipo(e.target.value as '' | TipoVehiculo)}>
              <option value="">Cualquiera</option>
              <option value="BICI">Bici</option>
              <option value="PATINETE">Patinete</option>
            </select>
          </label>
          <label className="campo">
            <span>Batería mínima (%)</span>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={100}
              step={1}
              value={bateriaMin}
              onChange={(e) => setBateriaMin(e.target.value)}
              aria-describedby="ayuda-bateria"
            />
          </label>
          <label className="campo">
            <span>Estación</span>
            <select value={estacionId} onChange={(e) => setEstacionId(e.target.value)}>
              <option value="">Cualquiera</option>
              {estaciones?.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="campo campo-check">
            <input type="checkbox" checked={soloDisponibles} onChange={(e) => setSoloDisponibles(e.target.checked)} />
            <span>Solo disponibles</span>
          </label>
        </div>
        <p id="ayuda-bateria" className="nota">
          Con batería mínima solo salen patinetes (las bicis no tienen batería).
        </p>
        <button type="submit" className="boton-principal">
          <Icono nombre="buscar" />
          Buscar
        </button>
      </form>
      {busqueda && (
        <Resultados
          filtros={busqueda.filtros}
          clave={`${JSON.stringify(busqueda.filtros)}-${busqueda.n}-${version}`}
          estaciones={estaciones}
          acciones={acciones}
        />
      )}
    </Seccion>
  );
}

function Resultados({
  filtros,
  clave,
  estaciones,
  acciones,
}: {
  filtros: FiltrosVehiculos;
  clave: string;
  estaciones: Estacion[] | null;
  acciones: Acciones;
}) {
  const resultado = useCarga(() => api.vehiculos(filtros), clave);
  return (
    <div className="resultados">
      <EstadoCarga carga={resultado} />
      {resultado.datos && (
        <>
          <p className="nota recuento" role="status">
            {resultado.datos.length} vehículos encontrados.
          </p>
          <ListaVehiculos
            vehiculos={resultado.datos}
            acciones={acciones}
            ubicacion={(v) => (v.zonaId ? `Zona ${v.zonaId}` : nombreEstacion(estaciones, v.estacionId))}
          />
        </>
      )}
    </div>
  );
}

// ---------- Reportar una incidencia (US-17) ----------

function ReportarIncidencia({
  usuario,
  informar,
  vehiculoId,
  setVehiculoId,
  refrescar,
}: Props & { vehiculoId: string; setVehiculoId: (id: string) => void; refrescar: () => void }) {
  const [tipo, setTipo] = useState<TipoIncidencia>('FRENOS');
  const [descripcion, setDescripcion] = useState('');

  async function reportar(e: FormEvent) {
    e.preventDefault();
    const r = await api.reportarIncidencia(vehiculoId.trim(), usuario.id, tipo, descripcion);
    informar(
      r,
      (d) =>
        `Incidencia de ${etiqueta(d.incidencia.tipo).toLowerCase()} (${etiqueta(d.incidencia.gravedad).toLowerCase()}) registrada sobre ${d.incidencia.vehiculoId}.`,
    );
    if (r.ok) {
      setDescripcion('');
      refrescar();
    }
  }

  return (
    <Seccion id="incidencia" titulo="Reportar una incidencia">
      <form className="formulario" onSubmit={reportar}>
        <div className="campos">
          <label className="campo">
            <span>Vehículo</span>
            <input
              id="incidencia-vehiculo"
              required
              placeholder="B-001 o P-001"
              value={vehiculoId}
              onChange={(e) => setVehiculoId(e.target.value)}
            />
          </label>
          <label className="campo">
            <span>Tipo</span>
            <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoIncidencia)}>
              {TIPOS_INCIDENCIA.map((t) => (
                <option key={t} value={t}>
                  {etiqueta(t)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="campo">
          <span>Descripción</span>
          <textarea rows={3} value={descripcion} onChange={(e) => setDescripcion(e.target.value)} aria-describedby="ayuda-descripcion" />
        </label>
        <p id="ayuda-descripcion" className="nota">
          Entre 5 y 200 caracteres ({descripcion.length}/200).
        </p>
        <button type="submit" className="boton-principal">
          Reportar
        </button>
      </form>
    </Seccion>
  );
}

// ---------- Mi cuenta (US-15) y contratar bono (US-14) ----------

function MiCuenta({ usuario, informar, version }: Props & { version: number }) {
  const cuenta = useCarga(() => api.cuenta(usuario.id), `cuenta-${version}`);
  const [tipo, setTipo] = useState<TipoBono>('BASICO');
  const [desde, setDesde] = useState(hoyMadrid());

  async function contratar(e: FormEvent) {
    e.preventDefault();
    const r = await api.contratarBono(usuario.id, tipo, desde);
    informar(r, (d) => `${etiqueta(d.bono.tipo)} contratado del ${dia(d.bono.desde)} al ${dia(d.bono.hasta)}.`);
    if (r.ok) cuenta.recargar();
  }

  return (
    <Seccion id="cuenta" titulo="Mi cuenta" extra={<BotonActualizar onClick={cuenta.recargar} que="mi cuenta" />}>
      <EstadoCarga carga={cuenta} />
      {cuenta.datos && (
        <dl className="cifras cifras-cuenta">
          <div className={cuenta.datos.bloqueo ? 'cifra-bloqueo' : ''}>
            <dt>Bloqueo</dt>
            <dd>{cuenta.datos.bloqueo ? `Hasta el ${fechaHora(cuenta.datos.bloqueo.hasta)}` : 'Sin bloqueo'}</dd>
          </div>
          <div>
            <dt>Pagado hoy</dt>
            <dd>{euros(cuenta.datos.pagadoHoyCent)}</dd>
          </div>
        </dl>
      )}
      <form className="formulario formulario-bono" onSubmit={contratar}>
        <h3>Contratar un bono</h3>
        <div className="campos">
          <label className="campo">
            <span>Tipo de bono</span>
            <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoBono)}>
              <option value="BASICO">Bono básico</option>
              <option value="PLUS">Bono plus</option>
            </select>
          </label>
          <label className="campo">
            <span>Desde</span>
            <input type="date" required value={desde} onChange={(e) => setDesde(e.target.value)} />
          </label>
        </div>
        <p className="nota">El bono dura 30 días a partir de la fecha de inicio.</p>
        <button type="submit" className="boton-principal">
          Contratar bono
        </button>
      </form>
    </Seccion>
  );
}
