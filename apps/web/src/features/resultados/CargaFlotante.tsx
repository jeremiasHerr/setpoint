import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { ID_TITULO_CARGA } from './CargaDelPartido';

const ANCHO = 460;
const TRAZO = 28;
const MARGEN = 16;
// El encabezado del organizador queda fijo arriba (decisión 149): el panel no se mete debajo.
const ENCABEZADO = 60;
const ANCHO_MINIMO = '(min-width: 1280px)';

type Ubicacion =
  | { tipo: 'modal' }
  // relleno: lo que hay que estirar el contenedor para que el panel no quede afuera de la página.
  | { tipo: 'lado'; left: number; top: number; centro: number; desde: number; relleno: number };

type Props = {
  // Se monta dentro del contenedor `relative` que envuelve las tarjetas de los partidos: el panel se
  // posiciona en él, así scrollea con la página.
  partidoId: number;
  alCerrar: () => void;
  // Mientras se guarda no se cierra.
  bloqueado: boolean;
  children: ReactNode;
};

// La tarjeta del partido que se ve: el cuadro está dos veces (por ronda y completo), y una de las
// dos está oculta según el ancho.
const tarjetaVisible = (raiz: HTMLElement, partidoId: number) =>
  Array.from(raiz.querySelectorAll<HTMLElement>(`[data-partido="${partidoId}"]`)).find((t) => t.getClientRects().length > 0) ?? null;

const mismaUbicacion = (a: Ubicacion | null, b: Ubicacion) =>
  a !== null &&
  (a.tipo === 'modal'
    ? b.tipo === 'modal'
    : b.tipo === 'lado' && a.left === b.left && a.top === b.top && a.centro === b.centro && a.desde === b.desde && a.relleno === b.relleno);

// La carga de un partido (decisión 172): un panel al lado de su tarjeta, unido a ella por un trazo de
// 1 px noche, como la llave que sale a la ronda siguiente. Si no hay lugar a los costados (debajo de
// 1280 px, o la tarjeta no se encuentra), es un modal, como las confirmaciones.
export function CargaFlotante({ partidoId, alCerrar, bloqueado, children }: Props) {
  const [ubicacion, setUbicacion] = useState<Ubicacion | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const espaciador = useRef<HTMLDivElement>(null);
  // El contenedor se toma desde un ancla propia: el ref de un padre todavía no está enganchado
  // cuando corre el useLayoutEffect del hijo.
  const ancla = useRef<HTMLSpanElement>(null);
  const medirDeNuevo = useRef<() => void>(() => {});
  // Lo último que llegó, para que los listeners no se vuelvan a armar con cada render.
  const ultimo = useRef({ alCerrar, bloqueado });
  useLayoutEffect(() => {
    ultimo.current = { alCerrar, bloqueado };
  });
  const cerrar = () => {
    if (!ultimo.current.bloqueado) ultimo.current.alCerrar();
  };

  // Mide dónde queda la tarjeta y decide de qué lado va el panel, o si va el modal.
  useLayoutEffect(() => {
    const raiz = ancla.current?.parentElement;
    if (!raiz) return;
    const medir = () => {
      const tarjeta = tarjetaVisible(raiz, partidoId);
      let nueva: Ubicacion = { tipo: 'modal' };
      if (tarjeta && window.matchMedia(ANCHO_MINIMO).matches) {
        const visible = document.documentElement.clientWidth;
        const t = tarjeta.getBoundingClientRect();
        const c = raiz.getBoundingClientRect();
        const centro = Math.round(t.top - c.top + t.height / 2);
        // Arranca a la altura de la tarjeta. Si se sale por abajo de la ventana, sube lo justo, sin
        // meterse debajo del encabezado y sin dejar el trazo fuera del panel.
        const alto = panel.current?.offsetHeight ?? 0;
        let top = centro - 44;
        if (alto > 0) {
          top = Math.min(top, window.innerHeight - MARGEN - c.top - alto);
          top = Math.max(top, ENCABEZADO + MARGEN - c.top, centro - alto + 24);
        }
        top = Math.round(top);
        const base = raiz.offsetHeight - (espaciador.current?.offsetHeight ?? 0);
        const relleno = Math.max(0, Math.round(top + alto + MARGEN - base));
        if (t.right + TRAZO + ANCHO <= visible - MARGEN) {
          const desde = Math.round(t.right - c.left);
          nueva = { tipo: 'lado', left: desde + TRAZO, top, centro, desde, relleno };
        } else if (t.left - TRAZO - ANCHO >= MARGEN) {
          const desde = Math.round(t.left - c.left) - TRAZO;
          nueva = { tipo: 'lado', left: desde - ANCHO, top, centro, desde, relleno };
        }
      }
      setUbicacion((anterior) => (mismaUbicacion(anterior, nueva) ? anterior : nueva));
    };
    medirDeNuevo.current = medir;
    // Si se llegó con un link (el tablero, los mensajes) y la tarjeta no está a la vista, se la trae
    // antes de ubicar el panel.
    const tarjeta = tarjetaVisible(raiz, partidoId);
    if (tarjeta && window.matchMedia(ANCHO_MINIMO).matches) {
      const t = tarjeta.getBoundingClientRect();
      if (t.top < ENCABEZADO || t.bottom > window.innerHeight) tarjeta.scrollIntoView({ block: 'center' });
    }
    medir();
    window.addEventListener('resize', medir);
    const observador = new ResizeObserver(medir);
    observador.observe(raiz);
    return () => {
      window.removeEventListener('resize', medir);
      observador.disconnect();
    };
  }, [partidoId]);

  // Con el panel ya dibujado se sabe su alto: se vuelve a ubicar antes de pintar, y cada vez que
  // crece (la vista previa, un aviso).
  const dibujadoAlLado = ubicacion?.tipo === 'lado';
  useLayoutEffect(() => {
    const elemento = panel.current;
    if (!dibujadoAlLado || !elemento) return;
    medirDeNuevo.current();
    const observador = new ResizeObserver(() => medirDeNuevo.current());
    observador.observe(elemento);
    return () => observador.disconnect();
  }, [dibujadoAlLado]);


  // Al lado del partido: clic afuera y Escape cierran. Un clic en otra tarjeta no cierra: ya navega
  // a ese partido.
  useEffect(() => {
    if (!dibujadoAlLado) return;
    const alApretar = (evento: PointerEvent) => {
      const objetivo = evento.target as Element | null;
      if (!objetivo || panel.current?.contains(objetivo) || objetivo.closest('[data-partido]')) return;
      cerrar();
    };
    const alTeclear = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') cerrar();
    };
    document.addEventListener('pointerdown', alApretar);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('pointerdown', alApretar);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [dibujadoAlLado]);

  // Al abrir, el foco va al primer casillero. Los casilleros llegan cuando carga el partido, así que
  // se espera al formulario. El panel ya quedó dentro de la ventana: no hace falta mover la página.
  useEffect(() => {
    if (ubicacion === null) return;
    const elemento = panel.current;
    if (!elemento) return;
    const enfocar = () => {
      if (!elemento.querySelector('form')) return false;
      elemento.querySelector<HTMLInputElement>('input:not(:disabled)')?.focus({ preventScroll: true });
      return true;
    };
    if (enfocar()) return;
    const observador = new MutationObserver(() => enfocar() && observador.disconnect());
    observador.observe(elemento, { childList: true, subtree: true });
    return () => observador.disconnect();
    // Solo al abrir cada partido, o al cambiar de tipo de panel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partidoId, ubicacion?.tipo]);

  // Al cerrar, el foco vuelve a la tarjeta del partido. Si el foco estaba en el panel, al sacarlo
  // del documento queda en el body; si ya estaba en otro lado (otra tarjeta), no se le roba.
  useEffect(() => {
    const raiz = ancla.current?.parentElement;
    return () => {
      const activo = document.activeElement;
      if (activo && activo !== document.body) return;
      if (raiz) tarjetaVisible(raiz, partidoId)?.focus({ preventScroll: true });
    };
  }, [partidoId]);

  const marca = <span ref={ancla} hidden />;
  if (ubicacion === null) return <>{marca}</>;
  if (ubicacion.tipo === 'modal') {
    return (
      <>
        {marca}
        <Hoja panelRef={panel} cerrar={cerrar}>
          {children}
        </Hoja>
      </>
    );
  }

  return (
    <>
      {marca}
      <div ref={espaciador} aria-hidden="true" style={{ height: ubicacion.relleno }} />
      <span aria-hidden="true" className="absolute h-px bg-noche" style={{ left: ubicacion.desde, top: ubicacion.centro, width: TRAZO }} />
      <div
        ref={panel}
        role="dialog"
        aria-labelledby={ID_TITULO_CARGA}
        // Si crece mientras se escribe y tiene que subir, sube sin saltar.
        className="absolute overflow-hidden rounded-tarjeta border border-noche bg-papel motion-safe:transition-[top] motion-safe:duration-150"
        style={{ left: ubicacion.left, top: ubicacion.top, width: ANCHO }}
      >
        {children}
      </div>
    </>
  );
}

// El modal de debajo de 1280: el <dialog> del navegador, como Confirmacion (decisión 096). En el
// celular va abajo, a todo el ancho, como una hoja.
function Hoja({ panelRef, cerrar, children }: { panelRef: RefObject<HTMLDivElement | null>; cerrar: () => void; children: ReactNode }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const elemento = dialogo.current;
    if (elemento && !elemento.open) elemento.showModal();
  }, []);

  return (
    <dialog
      ref={dialogo}
      aria-labelledby={ID_TITULO_CARGA}
      onCancel={(evento) => {
        evento.preventDefault();
        cerrar();
      }}
      onClose={cerrar}
      // El clic en el fondo desenfocado le llega al <dialog> mismo.
      onClick={(evento) => evento.target === evento.currentTarget && cerrar()}
      className="m-auto max-h-[90dvh] w-[min(560px,calc(100%-32px))] overflow-y-auto rounded-superficie border border-linea bg-papel p-0 text-noche backdrop:bg-noche/40 backdrop:backdrop-blur-[4px] max-sm:mt-auto max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none"
    >
      <div ref={panelRef}>{children}</div>
    </dialog>
  );
}
