// Los íconos de los botones (decisión 219), en un solo lugar para que la misma acción lleve siempre
// el mismo dibujo. Siguen design.md §10: SVG en línea, grilla de 24, trazo 1.8 con puntas redondeadas y
// el color del texto. El tamaño lo da quien los usa, con clases: size-5.
import type { ReactNode } from 'react';

type Props = { className?: string };

function Base({ className = 'size-5', children }: Props & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={`shrink-0 ${className}`}
    >
      {children}
    </svg>
  );
}

// Las tres líneas del menú, que se vuelven una X al abrirlo: es el mismo botón el que lo cierra.
export function IconoMenu({ abierto, className }: Props & { abierto: boolean }) {
  const linea = 'origin-center motion-safe:transition-[transform,opacity] motion-safe:duration-150';
  return (
    <Base className={className}>
      <path d="M4 12h16" className={`${linea} ${abierto ? 'rotate-45' : '-translate-y-[5px]'}`} />
      <path d="M4 12h16" className={`${linea} ${abierto ? 'opacity-0' : ''}`} />
      <path d="M4 12h16" className={`${linea} ${abierto ? '-rotate-45' : 'translate-y-[5px]'}`} />
    </Base>
  );
}

// Cerrar algo que se abrió, o quitar un renglón de una lista.
export function IconoCerrar({ className }: Props) {
  return (
    <Base className={className}>
      <path d="M18 6L6 18M6 6l12 12" />
    </Base>
  );
}

// Dos eslabones: copiar un link, no un texto cualquiera.
export function IconoLink({ className }: Props) {
  return (
    <Base className={className}>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </Base>
  );
}

// Ya se copió.
export function IconoTilde({ className }: Props) {
  return (
    <Base className={className}>
      <path d="M20 6L9 17l-5-5" />
    </Base>
  );
}

// Sale de esta pantalla: se abre en otra pestaña.
export function IconoAfuera({ className }: Props) {
  return (
    <Base className={className}>
      <path d="M15 3h6v6M10 14L21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </Base>
  );
}

export function IconoCompartir({ className }: Props) {
  return (
    <Base className={className}>
      <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M12 3v13M8 7l4-4 4 4" />
    </Base>
  );
}

// La flecha sale de la bandeja: un archivo que se sube.
export function IconoSubir({ className }: Props) {
  return (
    <Base className={className}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 8l5-5 5 5M12 3v12" />
    </Base>
  );
}

// La flecha entra en la bandeja: un archivo que se baja.
export function IconoBajar({ className }: Props) {
  return (
    <Base className={className}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" />
    </Base>
  );
}

// Un globo: escribirle a alguien, por WhatsApp.
export function IconoMensaje({ className }: Props) {
  return (
    <Base className={className}>
      <path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5.2A8.5 8.5 0 1 1 21 12z" />
    </Base>
  );
}

// Una lupa: buscar en una lista.
export function IconoBuscar({ className }: Props) {
  return (
    <Base className={className}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-4-4" />
    </Base>
  );
}

// Cuánto subió o bajó alguien en una tabla.
export function IconoFlecha({ abajo = false, className }: Props & { abajo?: boolean }) {
  return (
    <Base className={className}>
      <path d={abajo ? 'M12 5v14M6 13l6 6 6-6' : 'M12 19V5M6 11l6-6 6 6'} />
    </Base>
  );
}

// Las demás opciones de una fila.
export function IconoOpciones({ className }: Props) {
  return (
    <Base className={className}>
      <g fill="currentColor">
        <circle cx="12" cy="5" r="1" />
        <circle cx="12" cy="12" r="1" />
        <circle cx="12" cy="19" r="1" />
      </g>
    </Base>
  );
}

// Entrar a algo de una lista.
export function IconoEntrar({ className }: Props) {
  return (
    <Base className={className}>
      <path d="M9 5l7 7-7 7" />
    </Base>
  );
}

// Corregir los datos de alguien. La configuración de un torneo lleva el engranaje (decisión 101).
export function IconoLapiz({ className }: Props) {
  return (
    <Base className={className}>
      <path d="M21.17 6.81a2.82 2.82 0 0 0-3.98-3.98L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5zM15 5l4 4" />
    </Base>
  );
}

// Uno nuevo en lugar del anterior.
export function IconoRenovar({ className }: Props) {
  return (
    <Base className={className}>
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16M8 16H3v5" />
    </Base>
  );
}

// Dos que pasan a ser uno.
export function IconoUnir({ className }: Props) {
  return (
    <Base className={className}>
      <path d="M8 6l4-4 4 4M12 2v10.3a4 4 0 0 1-1.17 2.87L4 22M20 22l-5-5" />
    </Base>
  );
}

export function IconoCandado({ className }: Props) {
  return (
    <Base className={className}>
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </Base>
  );
}

// La puerta con la flecha: cerrar sesión.
export function IconoSalir({ className }: Props) {
  return (
    <Base className={className}>
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
    </Base>
  );
}
