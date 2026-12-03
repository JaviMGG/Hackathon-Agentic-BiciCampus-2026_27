// Dibujos SVG de BiciCampus: vehículos, docks e iconos de trazo único (2 px, puntas redondas).
// Son decorativos (aria-hidden): el texto de al lado o el aria-label del contenedor dice lo mismo.
import type { ReactNode } from 'react';

function Svg({ vista, clase, children }: { vista: string; clase?: string; children: ReactNode }) {
  return (
    <svg className={clase} viewBox={vista} aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  );
}

/** Rueda con dos radios cruzados: así se ve girar. */
function Rueda({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g className="rueda">
      <circle cx={cx} cy={cy} r={r} />
      <path d={`M${cx - r} ${cy}h${2 * r}M${cx} ${cy - r}v${2 * r}`} strokeWidth="1.2" />
    </g>
  );
}

export function IconoBici({ clase }: { clase?: string }) {
  return (
    <Svg vista="0 0 40 28" clase={`dibujo dibujo-bici ${clase ?? ''}`}>
      <Rueda cx={9} cy={19} r={7} />
      <Rueda cx={31} cy={19} r={7} />
      <path d="M9 19 15.5 9h11M19.5 19 15.5 9M19.5 19 27 9.5M9 19h10.5M26.5 9 31 19M24.5 5.5h4.5M13 7h5" />
    </Svg>
  );
}

export function IconoPatinete({ clase }: { clase?: string }) {
  return (
    <Svg vista="0 0 32 28" clase={`dibujo dibujo-patinete ${clase ?? ''}`}>
      <Rueda cx={6} cy={22} r={4} />
      <Rueda cx={25} cy={22} r={4} />
      <path d="M6 18.5h15.5L24 4.5M20.5 4.5h7" />
    </Svg>
  );
}

/** Dock libre: el arco de aparcamiento vacío. */
export function IconoDock({ clase }: { clase?: string }) {
  return (
    <Svg vista="0 0 20 28" clase={`dibujo dibujo-dock ${clase ?? ''}`}>
      <path d="M4 26V12a6 6 0 0 1 12 0v14" />
    </Svg>
  );
}

/** Imperdible de dorsal: la cabeza, el cierre y la aguja. */
export function Imperdible({ clase }: { clase?: string }) {
  return (
    <svg className={clase} viewBox="0 0 28 10" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 3h17.5a2 2 0 0 1 0 4H6" strokeWidth="1.4" />
      <circle cx="4" cy="5" r="2.6" strokeWidth="1.4" />
      <path d="M20 2.2h5.2v5.6H20z" fill="currentColor" strokeWidth="1" />
    </svg>
  );
}

/** Marca: una rueda de radios. */
export function Marca() {
  return (
    <svg className="marca-rueda" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <circle cx="24" cy="24" r="21" fill="#fff" />
      <g className="marca-radios" fill="none" stroke="currentColor" strokeLinecap="round">
        <circle cx="24" cy="24" r="16.5" strokeWidth="4" />
        <path d="M24 7.5v33M7.5 24h33M12.3 12.3l23.4 23.4M35.7 12.3 12.3 35.7" strokeWidth="1.6" />
        <circle cx="24" cy="24" r="3.4" fill="currentColor" stroke="none" />
      </g>
    </svg>
  );
}

const TRAZOS = {
  actualizar: 'M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 4v4.5H15',
  cerrar: 'M6.5 6.5l11 11M17.5 6.5l-11 11',
  flecha: 'M9 5.5 15.5 12 9 18.5',
  reponer: 'M12 3.5v10M7.5 9.5l4.5 4.5 4.5-4.5M4.5 16.5v4h15v-4',
  retirar: 'M12 14V4M7.5 8.5 12 4l4.5 4.5M4.5 16.5v4h15v-4',
  recoger: 'M5 12a7 7 0 1 0 2.1-5M5 4v4h4M12 9v3.5l2.5 1.5',
  recargar: 'M13 2.5 5 13.5h6.5l-1 8 8-11H12z',
  rebalanceo: 'M4 8.5h14M14.5 5 18 8.5 14.5 12M20 15.5H6M9.5 12 6 15.5 9.5 19',
  mantenimiento: 'M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9z',
  ok: 'M5 12.5 10 17.5 19 7',
  alerta: 'M12 4 21 19.5H3zM12 10v4M12 16.8v.2',
  buscar: 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 20 20',
  incidencia: 'M12 4 21 19.5H3zM12 10v4M12 16.8v.2',
  cuenta: 'M4 7.5h16v10H4zM4 11h16M7.5 15h3',
} as const;

export type NombreIcono = keyof typeof TRAZOS;

export function Icono({ nombre, clase }: { nombre: NombreIcono; clase?: string }) {
  return (
    <svg className={`icono ${clase ?? ''}`} viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}
