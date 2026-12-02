import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CambiarContrasena } from '../features/auth/CambiarContrasena';
import { Logo } from './Logo';

// El círculo de las iniciales es un botón que abre Cambiar la contraseña (decisión 162).
const circulo =
  'flex size-8 items-center justify-center rounded-full border border-borde-noche bg-noche-2 text-[13px] font-semibold text-white hover:border-pizarra-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

type ItemNavegacion = {
  etiqueta: string;
  href: string;
};

type Props = {
  organizacion: string;
  // Título de la pestaña del navegador, de lo más específico a lo más general; la organización va al final.
  titulo?: string[];
  navegacion?: ItemNavegacion[];
  activo?: string;
  // Iniciales de quien inició sesión, para el círculo de la derecha.
  iniciales?: string;
  // Si llega, aparece "Salir" al lado de las iniciales.
  alSalir?: () => void;
  // Clases de más para el encabezado: las pantallas del torneo lo estiran sobre el lugar de la columna.
  className?: string;
};

// En el celular el menú, las iniciales y Salir no entran en una fila: debajo de
// 768 px van en un panel que se abre con "Menú" (decisión 109).
export function EncabezadoOrganizador({ organizacion, titulo, navegacion = [], activo, iniciales, alSalir, className = '' }: Props) {
  const idPanel = useId();
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [cambiandoContrasena, setCambiandoContrasena] = useState(false);
  const cerrar = () => setAbierto(false);
  const abrirCambio = () => {
    setAbierto(false);
    setCambiandoContrasena(true);
  };
  const hayAlgo = navegacion.length > 0 || iniciales || alSalir;

  // Al abrir, el foco pasa al primer link para poder recorrer el panel con teclado.
  useEffect(() => {
    if (abierto) panel.current?.querySelector('a')?.focus();
  }, [abierto]);

  // Escape cierra y devuelve el foco al botón que abrió el panel.
  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        setAbierto(false);
        boton.current?.focus();
      }
    };
    document.addEventListener('keydown', alTeclear);
    return () => document.removeEventListener('keydown', alTeclear);
  }, [abierto]);

  // Fija arriba en todas las pantallas del organizador, para no perder el menú en un formulario largo
  // (decisión 149). Por encima de los menús de las filas (z-10) y por debajo del sorteo en pantalla
  // (z-50); con el panel abierto, sobre el velo.
  return (
    <header
      className={`sticky top-0 flex h-[60px] items-center justify-between gap-2 bg-noche-900 px-4 md:gap-6 md:px-7 ${
        abierto ? 'z-40' : 'z-30'
      } ${className}`}
    >
      {titulo && <title>{[...titulo, organizacion].join(' · ')}</title>}
      <div className="flex min-w-0 items-center gap-2.5 md:gap-3.5">
        <Link to="/inicio" aria-label="Ir al inicio" className="rounded-[7px]">
          <Logo sobreNoche />
        </Link>
        <div className="h-[18px] w-px bg-borde-noche" />
        <span title={organizacion} className="truncate text-[13px] whitespace-nowrap text-pizarra-400 md:text-sm">{organizacion}</span>
      </div>

      {hayAlgo && (
        <div className="hidden shrink-0 items-center gap-5 md:flex">
          {navegacion.length > 0 && (
            <nav className="flex items-center gap-1">
              {navegacion.map(({ etiqueta, href }) => {
                const esActivo = etiqueta === activo;
                return (
                  <Link
                    key={href}
                    to={href}
                    aria-current={esActivo ? 'page' : undefined}
                    className={`flex h-[34px] items-center rounded-lg px-[13px] text-sm ${
                      esActivo ? 'bg-noche-2 font-semibold text-white' : 'text-pizarra-400 hover:text-white'
                    }`}
                  >
                    {etiqueta}
                  </Link>
                );
              })}
            </nav>
          )}

          {iniciales && (
            <button type="button" onClick={abrirCambio} aria-label="Cambiar la contraseña" title="Cambiar la contraseña" className={circulo}>
              {iniciales}
            </button>
          )}

          {alSalir && (
            <button type="button" onClick={alSalir} className="text-sm text-pizarra-400 hover:text-white">
              Salir
            </button>
          )}
        </div>
      )}

      {hayAlgo && (
        <button
          ref={boton}
          type="button"
          aria-expanded={abierto}
          aria-controls={idPanel}
          onClick={() => setAbierto(!abierto)}
          className={`flex h-9 shrink-0 items-center rounded-control border border-borde-noche px-3 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:hidden ${abierto ? 'bg-noche-2' : ''}`}
        >
          {abierto ? 'Cerrar' : 'Menú'}
        </button>
      )}

      {abierto && (
        <>
          {/* Dentro del header, que con z-40 arma su propio apilamiento: con -z-10 el velo tapa la
              página pero queda debajo del logo y del botón. */}
          <div aria-hidden="true" onClick={cerrar} className="fixed inset-0 -z-10 bg-noche/40 backdrop-blur-[4px] md:hidden" />
          {/* El fondo de la franja, encima del velo: si no, el desenfoque mezcla la página blanca con el
              borde de abajo de la franja y queda una línea clara contra el panel. */}
          <div aria-hidden="true" className="absolute inset-0 -z-[5] bg-noche-900 md:hidden" />
          <nav
            ref={panel}
            id={idPanel}
            aria-label="Menú"
            className="absolute inset-x-0 top-full z-40 flex flex-col bg-noche-900 px-4 pt-1.5 pb-3.5 md:hidden"
          >
            {/* Sin borde arriba: el panel sigue a la franja, del mismo noche. Toda la fila se toca, pero el
                fondo del activo abraza la palabra, como en la compu. */}
            {navegacion.map(({ etiqueta, href }) => {
              const esActivo = etiqueta === activo;
              return (
                <Link
                  key={href}
                  to={href}
                  aria-current={esActivo ? 'page' : undefined}
                  onClick={cerrar}
                  className={`flex h-12 items-center rounded-control text-base focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white ${
                    esActivo ? 'font-semibold text-white' : 'font-medium text-pizarra-400 hover:text-white'
                  }`}
                >
                  <span className={`flex h-[38px] items-center rounded-lg px-3 ${esActivo ? 'bg-noche-2' : ''}`}>{etiqueta}</span>
                </Link>
              );
            })}

            {(iniciales || alSalir) && (
              <>
                <div className="my-2 h-px bg-borde-noche" />
                <div className="flex min-h-12 items-center justify-between gap-3 px-3">
                  <span className="flex min-w-0 items-center gap-2.5">
                    {iniciales && (
                      <button type="button" onClick={abrirCambio} aria-label="Cambiar la contraseña" className={`${circulo} shrink-0`}>
                        {iniciales}
                      </button>
                    )}
                    <span className="truncate text-sm text-pizarra-400">{organizacion}</span>
                  </span>
                  {alSalir && (
                    <button
                      type="button"
                      onClick={alSalir}
                      className="flex h-11 shrink-0 items-center px-1 text-[15px] font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      Salir
                    </button>
                  )}
                </div>
              </>
            )}
          </nav>
        </>
      )}

      {iniciales && <CambiarContrasena abierta={cambiandoContrasena} alCerrar={() => setCambiandoContrasena(false)} />}
    </header>
  );
}
