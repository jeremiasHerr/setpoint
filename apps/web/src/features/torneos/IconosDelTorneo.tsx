// Los íconos de las pestañas del torneo (Inscripciones · Zonas · Tablero · Resultados · Cierre).
// Siguen design.md §10: SVG en línea, grilla de 20, trazo 1.8 con puntas redondeadas y el color del
// texto (currentColor), nunca un hex. El color lo da quien los usa: `text-pizarra-400`, o `text-lona`
// en la pestaña activa.
import type { SVGProps } from 'react';

type Props = SVGProps<SVGSVGElement>;

function Base({ children, ...props }: Props) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      {children}
    </svg>
  );
}

// Una persona que se suma.
export function IconoInscripciones(props: Props) {
  return (
    <Base {...props}>
      <circle cx="8" cy="6.5" r="3" />
      <path d="M2.75 17c0-2.9 2.35-5 5.25-5s5.25 2.1 5.25 5" />
      <path d="M15.75 5.75v5M13.25 8.25h5" />
    </Base>
  );
}

// La matriz de zona, con la diagonal marcada: todos contra todos.
export function IconoZonas(props: Props) {
  return (
    <Base {...props}>
      <rect x="2.75" y="2.75" width="14.5" height="14.5" rx="2" />
      <path d="M10 2.75v14.5M2.75 10h14.5" />
      <path d="M6.375 6.375h.01M13.625 13.625h.01" strokeWidth={3} />
    </Base>
  );
}

// La barra de marcas: tres partidos jugados y uno pendiente, punteado.
export function IconoTablero(props: Props) {
  return (
    <Base {...props}>
      <path d="M4 5v10M8 5v10M12 5v10" />
      <path d="M16 5v10" strokeDasharray="0.01 3.33" />
    </Base>
  );
}

// El marcador: dos jugadores y la columna de los sets.
export function IconoResultados(props: Props) {
  return (
    <Base {...props}>
      <rect x="2.75" y="4.25" width="14.5" height="11.5" rx="2" />
      <path d="M2.75 10h14.5M12.5 4.25v11.5" />
    </Base>
  );
}

// La copa: el torneo se cierra con los campeones.
export function IconoCierre(props: Props) {
  return (
    <Base {...props}>
      <path d="M6.25 3.25h7.5V7.5a3.75 3.75 0 0 1-7.5 0z" />
      <path d="M6.25 5H4.6a1.75 1.75 0 0 0 0 3.5h1.9M13.75 5h1.65a1.75 1.75 0 0 1 0 3.5h-1.9" />
      <path d="M10 11.25v3.5M6.75 16.75h6.5" />
    </Base>
  );
}
