// Shell de BiciCampus: selector de usuario de demo (sin login, E0), vista según el rol y zona de avisos.
import { useState } from 'react';
import './App.css';
import { USUARIOS, type ErrorApi, type Informar } from './api';
import { MensajeError } from './comun';
import { etiqueta } from './formato';
import { Icono, IconoBici, Marca } from './iconos';
import { useGuardado } from './useApi';
import { VistaGestor } from './VistaGestor';
import { VistaOperario } from './VistaOperario';
import { VistaUsuario } from './VistaUsuario';

type Aviso = { n: number } & ({ tipo: 'ok'; texto: string } | { tipo: 'error'; error: ErrorApi });

export function App() {
  const [usuarioId, setUsuarioId] = useGuardado('bicicampus.usuario', 'u1');
  const usuario = USUARIOS.find((u) => u.id === usuarioId) ?? USUARIOS[0];
  const [aviso, setAviso] = useState<Aviso | null>(null);

  // Resultado de la última acción: éxito o error { code, message } de la API (ADR-004).
  const informar: Informar = (r, exito) => {
    setAviso((previo) => {
      const n = (previo?.n ?? 0) + 1;
      return r.ok ? { n, tipo: 'ok', texto: exito(r.datos) } : { n, tipo: 'error', error: r.error };
    });
  };

  return (
    <>
      <header className="cabecera">
        <div className="cabecera-interior">
          <div className="marca">
            <Marca />
            <div>
              <h1>BiciCampus</h1>
              <p className="subtitulo">Bicis y patinetes compartidos del campus de Vera</p>
            </div>
          </div>
          <label className="campo selector-usuario">
            <span>Usuario de demo</span>
            <select
              value={usuario.id}
              onChange={(e) => {
                setUsuarioId(e.target.value);
                setAviso(null);
              }}
            >
              {USUARIOS.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.id} · {u.nombre} ({u.rol})
                </option>
              ))}
            </select>
          </label>
        </div>
        {/* Las líneas de la pista: la bici entra rodando al cargar (sin movimiento si se ha pedido reducirlo). */}
        <div className="velodromo" aria-hidden="true">
          <span className="velodromo-linea velodromo-negra" />
          <span className="velodromo-linea velodromo-roja" />
          <span className="velodromo-linea velodromo-azul" />
          <span className="velodromo-ciclista">
            <IconoBici />
          </span>
        </div>
      </header>

      {/* key: al cambiar de usuario, la vista empieza de cero */}
      <main className={`contenido contenido-${usuario.rol.toLowerCase()}`} key={usuario.id}>
        <p className="rol">
          <span className={`rol-insignia rol-${usuario.rol.toLowerCase()}`}>{etiqueta(usuario.rol)}</span>
          <span>
            Vista de <strong>{etiqueta(usuario.rol).toLowerCase()}</strong> · {usuario.nombre}
          </span>
        </p>
        {usuario.rol === 'USUARIO' && <VistaUsuario usuario={usuario} informar={informar} />}
        {usuario.rol === 'OPERARIO' && <VistaOperario usuario={usuario} informar={informar} />}
        {usuario.rol === 'GESTOR' && <VistaGestor usuario={usuario} />}
      </main>

      {/* Regiones vivas fijas: los lectores de pantalla anuncian cada aviso nuevo. */}
      <div className="avisos">
        <div role="status" aria-live="polite">
          {aviso?.tipo === 'ok' && (
            <p key={aviso.n} className="aviso aviso-ok">
              {/* Línea de meta: cada acción que sale bien cruza la meta. */}
              <span className="meta" aria-hidden="true">
                <span className="meta-cuadros" />
                <IconoBici />
              </span>
              <span>{aviso.texto}</span>
              <button type="button" className="boton-cerrar" onClick={() => setAviso(null)} aria-label="Cerrar aviso">
                <Icono nombre="cerrar" />
              </button>
            </p>
          )}
        </div>
        <div role="alert">
          {aviso?.tipo === 'error' && (
            <p key={aviso.n} className="aviso aviso-error">
              <Icono nombre="alerta" />
              <span>
                <MensajeError error={aviso.error} />
              </span>
              <button type="button" className="boton-cerrar" onClick={() => setAviso(null)} aria-label="Cerrar aviso">
                <Icono nombre="cerrar" />
              </button>
            </p>
          )}
        </div>
      </div>
    </>
  );
}

export default App;
