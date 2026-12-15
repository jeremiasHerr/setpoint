import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CambiarContrasena } from '../features/auth/CambiarContrasena';
import { IconoCandado, IconoMenu, IconoSalir } from './Iconos';
import { Logo } from './Logo';

// El círculo de las iniciales abre el menú de la cuenta: Cambiar la contraseña (decisión 162) y Cerrar
// sesión (decisión 178).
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
  // Si llega, el menú de la cuenta suma "Cerrar sesión".
  alSalir?: () => void;
  // Clases de más para el encabezado: las pantallas del torneo lo estiran sobre el lugar de la columna.
  className?: string;
};

// En el celular el menú y la cuenta (contraseña y Cerrar sesión, decisión 178) no entran en una fila: debajo de
// 768 px van en un panel que se abre con las tres líneas (decisiones 109 y 219).
export function EncabezadoOrganizador({ organizacion, titulo, navegacion = [], activo, iniciales, alSalir, className = '' }: Props) {
  const idPanel = useId();
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [cambiandoContrasena, setCambiandoContrasena] = useState(false);
  const [menuCuenta, setMenuCuenta] = useState(false);
  const cuenta = useRef<HTMLDivElement>(null);
  const botonCuenta = useRef<HTMLButtonElement>(null);
  const cerrar = () => setAbierto(false);
  const abrirCambio = () => {
    setAbierto(false);
    setMenuCuenta(false);
    setCambiandoContrasena(true);
  };

  // El menú de la cuenta se cierra al hacer clic afuera, y con Escape, que devuelve el foco al círculo.
  useEffect(() => {
    if (!menuCuenta) return;
    const cerrarAfuera = (evento: MouseEvent) => {
      if (!cuenta.current?.contains(evento.target as Node)) setMenuCuenta(false);
    };
    const cerrarConEscape = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        setMenuCuenta(false);
        botonCuenta.current?.focus();
      }
    };
    document.addEventListener('mousedown', cerrarAfuera);
    document.addEventListener('keydown', cerrarConEscape);
    return () => {
      document.removeEventListener('mousedown', cerrarAfuera);
      document.removeEventListener('keydown', cerrarConEscape);
    };
  }, [menuCuenta]);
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

          {/* Un borde de 1 px sobre papel, sin sombra, como los menús de las filas (design.md §2). */}
          {iniciales && (
            <div ref={cuenta} className="relative">
              <button
                ref={botonCuenta}
                type="button"
                onClick={() => setMenuCuenta(!menuCuenta)}
                aria-label="Tu cuenta"
                title="Tu cuenta"
                aria-expanded={menuCuenta}
                className={circulo}
              >
                {iniciales}
              </button>
              {menuCuenta && (
                <div className="absolute top-full right-0 mt-2 flex w-[220px] flex-col overflow-hidden rounded-[12px] border border-linea bg-papel py-1 text-left text-noche">
                  <button type="button" onClick={abrirCambio} className="flex items-center gap-[11px] px-3.5 py-[11px] text-left text-sm font-medium hover:bg-niebla focus-visible:bg-niebla focus-visible:outline-none">
                    <IconoCandado className="size-[17px] text-pizarra-500" />
                    Cambiar la contraseña
                  </button>
                  {alSalir && (
                    <button
                      type="button"
                      onClick={alSalir}
                      className="flex items-center gap-[11px] border-t border-linea-suave px-3.5 py-[11px] text-left text-sm font-medium hover:bg-niebla focus-visible:bg-niebla focus-visible:outline-none"
                    >
                      <IconoSalir className="size-[17px] text-pizarra-500" />
                      Cerrar sesión
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {hayAlgo && (
        <button
          ref={boton}
          type="button"
          aria-label={abierto ? 'Cerrar el menú' : 'Menú'}
          aria-expanded={abierto}
          aria-controls={idPanel}
          onClick={() => setAbierto(!abierto)}
          // El dibujo, y no su área de toque, termina donde termina la página.
          className="-mr-2.5 flex size-11 shrink-0 items-center justify-center rounded-control text-white hover:bg-noche-2 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white md:hidden"
        >
          <IconoMenu abierto={abierto} className="size-6" />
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
                {/* Las mismas dos opciones que el menú de la cuenta en la compu, como filas del panel. */}
                {iniciales && (
                  <button
                    type="button"
                    onClick={abrirCambio}
                    className="flex h-12 items-center gap-3 rounded-control px-3 text-left text-base font-medium text-pizarra-400 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white"
                  >
                    <IconoCandado className="size-[19px]" />
                    Cambiar la contraseña
                  </button>
                )}
                {alSalir && (
                  <button
                    type="button"
                    onClick={alSalir}
                    className="flex h-12 items-center gap-3 rounded-control px-3 text-left text-base font-medium text-pizarra-400 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white"
                  >
                    <IconoSalir className="size-[19px]" />
                    Cerrar sesión
                  </button>
                )}
              </>
            )}
          </nav>
        </>
      )}

      {iniciales && <CambiarContrasena abierta={cambiandoContrasena} alCerrar={() => setCambiandoContrasena(false)} />}
    </header>
  );
}
