import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

export type Variante = 'principal' | 'organizador' | 'secundario' | 'suave' | 'claro' | 'noche';

// El principal es el noche de la barra con el texto blanco: el color queda para los estados
// (decisión 115). "organizador" es el mismo botón; queda el nombre para no tocar cada pantalla. El
// secundario va en papel con borde. Con el mouse, el noche se aclara a pizarra y el secundario toma
// la línea suave. "claro" es el principal sobre una superficie noche, dado vuelta: papel con texto
// noche (design.md §6, Botones), como en Ingresar (decisión 148). Deshabilitados, no reaccionan.
const principal = 'bg-noche-900 text-white not-disabled:hover:bg-pizarra-700 focus-visible:outline-noche';
const estilos: Record<Variante, string> = {
  principal,
  organizador: principal,
  secundario: 'border border-linea bg-papel text-noche not-disabled:hover:bg-linea-suave focus-visible:outline-noche',
  // Solo para un ícono que acompaña y no compite: sin borde hasta pasar el mouse (decisión 219).
  suave: 'text-pizarra-500 not-disabled:hover:bg-linea-suave not-disabled:hover:text-noche focus-visible:outline-noche',
  claro: 'bg-papel text-noche-900 not-disabled:hover:bg-linea-suave focus-visible:outline-white',
  // El secundario sobre una superficie noche: sin relleno, con el borde de la noche (decisión 210).
  noche: 'border border-borde-noche bg-transparent text-white not-disabled:hover:bg-noche-2 focus-visible:outline-white',
};

// not-disabled y no enabled: un link nunca es :enabled, y así el mismo aspecto vale para <button> y <Link>.
// Al apretar, apenas más chico; con el teclado, un anillo de 2 px en noche, o en blanco sobre noche.
// Es un outline y no una sombra: el producto no tiene sombras (design.md §2).
const estados =
  'motion-safe:transition-[transform,background-color] motion-safe:duration-100 not-disabled:active:scale-[.97] focus-visible:outline-2 focus-visible:outline-offset-2';

type Aspecto = {
  variante?: Variante;
  grande?: boolean;
  // Un botón que es solo un ícono (decisión 219): esto es lo que hace, y lo dice al pasar el mouse, al
  // llegar con el teclado y en el lector de pantalla. Mide 44, el área de toque, aunque el dibujo sea de 20.
  soloIcono?: string;
  // El nombre va debajo del botón; arriba, donde la tarjeta o la lista lo cortaría.
  nombreArriba?: boolean;
  // El nombre sale hacia la derecha: para un botón que está contra el borde izquierdo.
  nombreALaDerecha?: boolean;
  // El nombre a la vista sin el mouse encima: "Copiado", que en el celular es lo único que lo dice.
  nombreALaVista?: boolean;
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & Aspecto;

// Las clases salen de un solo lugar: el botón y el link con aspecto de botón (BotonLink) las comparten.
function clasesDeBoton({ variante = 'secundario', grande = false, soloIcono }: Aspecto, className = '') {
  const medida = soloIcono ? 'group/icono relative size-11 shrink-0' : `${grande ? 'h-12' : 'h-10'} px-4`;
  return `inline-flex ${medida} items-center justify-center gap-2 rounded-control text-[15px] font-medium disabled:opacity-40 ${estados} ${estilos[variante]} ${className}`;
}

// El ícono y, si es un botón sin texto, su nombre en una etiqueta. No es el `title` del navegador, que
// tarda y no aparece con el teclado. Para el lector de pantalla ya está el aria-label.
function Contenido({ variante, soloIcono, nombreArriba, nombreALaDerecha, nombreALaVista, children }: Aspecto & { children?: ReactNode }) {
  if (!soloIcono) return children;
  const sobreNoche = variante === 'noche' || variante === 'claro';
  return (
    <>
      {children}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute z-20 rounded-control px-2.5 py-1 text-[13px] font-medium whitespace-nowrap ${
          nombreALaDerecha ? 'left-0' : 'right-0'
        } ${nombreArriba ? 'bottom-full mb-1.5' : 'top-full mt-1.5'} ${
          sobreNoche ? 'bg-papel text-noche' : 'bg-noche text-white'
        } ${nombreALaVista ? '' : 'opacity-0 group-hover/icono:opacity-100 group-focus-visible/icono:opacity-100'}`}
      >
        {soloIcono}
      </span>
    </>
  );
}

export function Boton({ variante, grande, soloIcono, nombreArriba, nombreALaDerecha, nombreALaVista, type = 'button', className, children, ...props }: Props) {
  const aspecto = { variante, grande, soloIcono, nombreArriba, nombreALaDerecha, nombreALaVista };
  return (
    <button type={type} aria-label={soloIcono} className={clasesDeBoton(aspecto, className)} {...props}>
      <Contenido {...aspecto}>{children}</Contenido>
    </button>
  );
}

// Un link que se ve como botón: navegar es un link, así se abre en otra pestaña y se ve a dónde lleva.
export function BotonLink({ variante, grande, soloIcono, nombreArriba, nombreALaDerecha, nombreALaVista, className, children, ...props }: LinkProps & Aspecto) {
  const aspecto = { variante, grande, soloIcono, nombreArriba, nombreALaDerecha, nombreALaVista };
  return (
    <Link aria-label={soloIcono} className={clasesDeBoton(aspecto, className)} {...props}>
      <Contenido {...aspecto}>{children}</Contenido>
    </Link>
  );
}

// Un link a otro sitio que se ve como botón, como el que abre WhatsApp: se abre en otra pestaña.
export function BotonAfuera({
  variante,
  grande,
  soloIcono,
  nombreArriba,
  nombreALaDerecha,
  nombreALaVista,
  className,
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & Aspecto) {
  const aspecto = { variante, grande, soloIcono, nombreArriba, nombreALaDerecha, nombreALaVista };
  return (
    <a target="_blank" rel="noopener noreferrer" aria-label={soloIcono} className={clasesDeBoton(aspecto, className)} {...props}>
      <Contenido {...aspecto}>{children}</Contenido>
    </a>
  );
}
