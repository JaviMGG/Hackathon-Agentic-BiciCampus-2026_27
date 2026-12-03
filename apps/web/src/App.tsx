// Shell de BiciCampus: selector de usuario de demo (sin login, E0), vista según el rol y zona de avisos.
import { useState } from 'react';
import './App.css';
import { USUARIOS, type ErrorApi, type Informar } from './api';
import { MensajeError } from './comun';
import { etiqueta } from './formato';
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
          <div>
            <h1>BiciCampus</h1>
            <p className="subtitulo">Bicis y patinetes compartidos del campus de Vera</p>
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
      </header>

      {/* key: al cambiar de usuario, la vista empieza de cero */}
      <main className="contenido" key={usuario.id}>
        <p className="rol">
          Vista de <strong>{etiqueta(usuario.rol).toLowerCase()}</strong> · {usuario.nombre}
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
              <span>{aviso.texto}</span>
              <button type="button" className="boton-cerrar" onClick={() => setAviso(null)} aria-label="Cerrar aviso">
                ×
              </button>
            </p>
          )}
        </div>
        <div role="alert">
          {aviso?.tipo === 'error' && (
            <p key={aviso.n} className="aviso aviso-error">
              <span>
                <MensajeError error={aviso.error} />
              </span>
              <button type="button" className="boton-cerrar" onClick={() => setAviso(null)} aria-label="Cerrar aviso">
                ×
              </button>
            </p>
          )}
        </div>
      </div>
    </>
  );
}

export default App;
