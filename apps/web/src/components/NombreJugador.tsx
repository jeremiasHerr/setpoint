import { formasDelNombre, nombreCompleto } from '@setpoint/shared';
import { useLayoutEffect, useRef, type ReactNode } from 'react';

type Persona = { nombre: string; apellido: string };

// Las de formasDelNombre, que son siempre cuatro.
const FORMAS = 4;

const conEspacio = (forma: string) => (forma ? `${forma} ` : '');

// Deja en la línea la primera forma de los nombres que entra: "Tomas Agustin Mengon", "Tomas A.
// Mengon", "T. Mengon" o "Mengon" (decisión 218). Todos los nombres
// de una línea se abrevian a la vez. Se escribe directo en el texto, sin estado, para que no se vea el
// paso de una forma a otra.
function abreviarSiNoEntra(linea: HTMLElement) {
  const nombres = [...linea.querySelectorAll<HTMLElement>('[data-nombre]')].map((el) => ({
    el,
    // Con su espacio adentro: si queda el apellido solo, no sobra ninguno.
    formas: formasDelNombre(el.dataset.nombre!).map(conEspacio),
  }));
  const contenido = document.createRange();
  contenido.selectNodeContents(linea);
  for (let paso = 0; paso < FORMAS; paso++) {
    for (const { el, formas } of nombres) {
      if (el.textContent !== formas[paso]) el.textContent = formas[paso];
    }
    // Con decimales: scrollWidth redondea, y por medio píxel el navegador igual corta con "…".
    if (contenido.getBoundingClientRect().width <= linea.getBoundingClientRect().width + 0.1) return;
  }
}

// El nombre y el apellido, para usar adentro de LineaDeNombres.
export function Nombre({ jugador: { nombre, apellido }, claseApellido }: { jugador: Persona; claseApellido?: string }) {
  return (
    <>
      <span data-nombre={nombre}>{conEspacio(formasDelNombre(nombre)[0])}</span>
      {claseApellido ? <span className={claseApellido}>{apellido}</span> : apellido}
    </>
  );
}

// Una línea con uno o más nombres, que se abrevian si no entran. El texto va en `title` entero.
export function LineaDeNombres({ className = '', title, children }: { className?: string; title?: string; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);

  // En cada render: si cambió el jugador o el peso de la letra, hay que medir de nuevo.
  useLayoutEffect(() => abreviarSiNoEntra(ref.current!));

  useLayoutEffect(() => {
    const linea = ref.current!;
    let sigue = true;
    const medir = () => {
      if (sigue) abreviarSiNoEntra(linea);
    };
    // Se mira al contenedor: la línea ya abreviada no crece sola cuando aparece lugar.
    const observador = new ResizeObserver(medir);
    observador.observe(linea.parentElement!);
    void document.fonts.ready.then(medir);
    return () => {
      sigue = false;
      observador.disconnect();
    };
  }, []);

  return (
    <span ref={ref} title={title} className={`block max-w-full min-w-0 truncate ${className}`}>
      {children}
    </span>
  );
}

export function NombreJugador({ jugador, className, claseApellido }: { jugador: Persona; className?: string; claseApellido?: string }) {
  return (
    <LineaDeNombres className={className} title={nombreCompleto(jugador)}>
      <Nombre jugador={jugador} claseApellido={claseApellido} />
    </LineaDeNombres>
  );
}

// "Walter Curihual · Pablo Nieva": los dos de un partido en una línea. Sin jugador todavía, "a definir".
export function NombresDelPartido({
  a,
  b,
  className,
  claseA,
  claseB,
}: {
  a: Persona | null;
  b: Persona | null;
  className?: string;
  claseA?: string;
  claseB?: string;
}) {
  const entero = (j: Persona | null) => (j ? nombreCompleto(j) : 'a definir');
  return (
    <LineaDeNombres className={className} title={`${entero(a)} · ${entero(b)}`}>
      <span className={claseA}>{a ? <Nombre jugador={a} /> : 'a definir'}</span>
      <span className="text-pizarra-450"> · </span>
      <span className={claseB}>{b ? <Nombre jugador={b} /> : 'a definir'}</span>
    </LineaDeNombres>
  );
}
