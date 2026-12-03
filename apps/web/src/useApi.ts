// Hooks compartidos: carga de datos de la API y estado guardado en el navegador.
import { useCallback, useEffect, useState } from 'react';
import type { ErrorApi, Resultado } from './api';

export interface Carga<T> {
  datos: T | null;
  error: ErrorApi | null;
  cargando: boolean;
  recargar: () => void;
}

/** Carga datos al montar y cada vez que cambia `clave` (resume de qué depende la petición). Sin polling. */
export function useCarga<T>(cargar: () => Promise<Resultado<T>>, clave: string): Carga<T> {
  const [vuelta, setVuelta] = useState(0);
  const actual = `${clave}#${vuelta}`;
  // `de` dice a qué petición corresponden los datos: si no es la actual, se está cargando.
  const [estado, setEstado] = useState<{ de: string | null; datos: T | null; error: ErrorApi | null }>({
    de: null,
    datos: null,
    error: null,
  });

  useEffect(() => {
    let vigente = true;
    void cargar().then((r) => {
      if (!vigente) return;
      setEstado(r.ok ? { de: actual, datos: r.datos, error: null } : { de: actual, datos: null, error: r.error });
    });
    return () => {
      vigente = false;
    };
    // `cargar` es una función nueva en cada render: la dependencia real es `clave` (más la vuelta de recargar).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actual]);

  const recargar = useCallback(() => setVuelta((v) => v + 1), []);
  return { datos: estado.datos, error: estado.error, cargando: estado.de !== actual, recargar };
}

// Si localStorage no está (SSR, modo privado), se guarda en memoria durante la sesión.
const memoria = new Map<string, string>();

function leer(clave: string): string | null {
  try {
    const valor = window.localStorage.getItem(clave);
    if (valor !== null) return valor;
  } catch {
    // sin localStorage
  }
  return memoria.get(clave) ?? null;
}

function escribir(clave: string, valor: string | null): void {
  if (valor === null) memoria.delete(clave);
  else memoria.set(clave, valor);
  try {
    if (valor === null) window.localStorage.removeItem(clave);
    else window.localStorage.setItem(clave, valor);
  } catch {
    // sin localStorage: queda en memoria
  }
}

/** Estado que sobrevive al cambio de usuario y a recargar la página (si hay localStorage). */
export function useGuardado<T>(clave: string, inicial: T): [T, (valor: T) => void] {
  const [valor, setValor] = useState<T>(() => {
    const texto = leer(clave);
    if (texto === null) return inicial;
    try {
      return JSON.parse(texto) as T;
    } catch {
      return inicial;
    }
  });
  const guardar = useCallback(
    (nuevo: T) => {
      setValor(nuevo);
      escribir(clave, nuevo === null ? null : JSON.stringify(nuevo));
    },
    [clave],
  );
  return [valor, guardar];
}
