import type { FichaDelJugador, RecordDelJugador } from '@setpoint/shared';
import type { ReactNode } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { BotonLink } from '../components/Boton';
import { EncabezadoOrganizador } from '../components/EncabezadoOrganizador';
import { EncabezadoPublico } from '../components/EncabezadoPublico';
import { Esqueleto } from '../components/Esqueleto';
import { LinkDeVuelta } from '../components/LinkDeVuelta';
import { Migas } from '../components/Migas';
import { Numero } from '../components/Numero';
import { leerSesion, type Sesion } from '../features/auth/sesion';
import { useCerrarSesion } from '../features/auth/useCerrarSesion';
import { BotonCompartir } from '../features/cuadros/BotonCompartir';
import { PartidosDeLaFicha } from '../features/ficha/PartidosDeLaFicha';
import { PuntosPorTorneo } from '../features/ficha/PuntosPorTorneo';
import { TorneosDeLaFicha } from '../features/ficha/TorneosDeLaFicha';
import { useFichaPublica } from '../features/ficha/useFichaPublica';
import { vueltaDelEstado, type VueltaDeLaFicha } from '../features/ficha/vuelta';
import { iniciales, navegacionOrganizador } from '../features/organizador/encabezado';
import { EncabezadoDelTorneo } from '../features/torneos/EncabezadoDelTorneo';
import { ErrorApi } from '../lib/api';

function mensajeDeError(error: Error) {
  if (error instanceof ErrorApi && (error.codigo === 'ORGANIZACION_NO_ENCONTRADA' || error.codigo === 'JUGADOR_NO_ENCONTRADO')) {
    return 'No encontramos a ese jugador. Revisá el enlace.';
  }
  if (error instanceof ErrorApi && error.codigo === 'SIN_CONEXION') return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
  return 'No pudimos cargar la ficha. Probá de nuevo en unos minutos.';
}

// La ficha del jugador para cualquiera con el enlace, sin cuenta (F17): sus números, sus puntos por
// torneo del calendario, los torneos que jugó y sus partidos. Se llega desde el ranking, desde las
// zonas del torneo en vivo (decisión 074) y, quien administra, desde el nombre en Jugadores; vuelve a la página desde la que se llegó (decisión 102).
// Ningún dato de contacto. Quien administra el circuito la ve con su encabezado, el fondo blanco de
// sus pantallas y, si llegó desde un torneo, la columna de ese torneo (decisión 190).
export function FichaPublicaPage() {
  const { slug = '', id = '' } = useParams();
  const ficha = useFichaPublica(slug, id);
  const estado = useLocation().state;
  const sesion = leerSesion();
  const administra = sesion?.organizacion.slug === slug ? sesion : null;
  const desde = vueltaDelEstado(estado);
  const torneoId = administra ? desde?.torneoId : undefined;
  const nombre = ficha.data ? `${ficha.data.nombre} ${ficha.data.apellido}` : undefined;

  const contenido = (
    <>
      {ficha.isPending && <Esqueleto forma="lista" />}
      {ficha.error && <p className="text-[15px] text-pizarra-700">{mensajeDeError(ficha.error)}</p>}
      {ficha.data && <Ficha ficha={ficha.data} slug={slug} desde={desde} administra={administra !== null} />}
    </>
  );

  if (!administra) {
    return (
      <>
        <EncabezadoPublico organizacion={ficha.data?.organizacion} ancho="ancho" />
        <main className="mx-auto flex min-h-screen max-w-[480px] flex-col gap-[22px] px-4 pt-5 pb-7 lg:max-w-[1040px] lg:px-8">
          {contenido}
        </main>
      </>
    );
  }

  // Con un torneo de contexto, sus migas, sin la columna ni las pestañas del torneo (decisión 192).
  return (
    <div className="min-h-screen bg-papel">
      {torneoId ? (
        <EncabezadoDelTorneo sesion={administra} torneoId={torneoId} aqui={nombre ?? 'Ficha'} sinPantallas />
      ) : (
        <EncabezadoJugadores sesion={administra} nombre={nombre} />
      )}
      <main className="mx-auto flex max-w-[480px] flex-col gap-[22px] px-4 pt-6 pb-10 lg:max-w-[1180px] lg:px-8">{contenido}</main>
    </div>
  );
}

// Sin un torneo de contexto (desde Jugadores o el ranking), el encabezado del organizador en
// Jugadores, con sus migas.
function EncabezadoJugadores({ sesion, nombre }: { sesion: Sesion; nombre?: string }) {
  const cerrarSesion = useCerrarSesion();
  return (
    <>
      <EncabezadoOrganizador
        organizacion={sesion.organizacion.nombre}
        navegacion={navegacionOrganizador}
        activo="Jugadores"
        iniciales={iniciales(sesion.usuario.nombre)}
        alSalir={cerrarSesion}
      />
      <div className="border-b border-linea px-4 py-[18px] md:px-7">
        <Migas anteriores={[{ etiqueta: 'Jugadores', ruta: '/padron' }]}>
          <span className="font-medium text-noche">{nombre ?? 'Ficha'}</span>
        </Migas>
      </div>
    </>
  );
}

type PropsFicha = {
  ficha: FichaDelJugador;
  slug: string;
  desde: VueltaDeLaFicha | null;
  // Quien administra ya tiene las migas arriba: la vuelta pasa a "Ver en vivo".
  administra: boolean;
};

function Ficha({ ficha, slug, desde, administra }: PropsFicha) {
  const nombre = `${ficha.nombre} ${ficha.apellido}`;
  const { ranking } = ficha;
  // Sin saber de dónde se llegó (un link compartido), vuelve al ranking, si el circuito lo lleva.
  const vuelta = desde ?? (ranking ? { ruta: `/c/${slug}/ranking`, etiqueta: 'Ranking' } : null);

  return (
    <>
      <title>{`${nombre} · ${ficha.organizacion}`}</title>
      {/* La vuelta y Compartir arriba, en una línea. Quien administra y llegó desde Jugadores ya tiene
          las migas: sin otra página de la que volver, no hay vuelta. */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {administra && !desde ? (
          <span />
        ) : vuelta ? (
          <LinkDeVuelta ruta={vuelta.ruta}>{vuelta.etiqueta}</LinkDeVuelta>
        ) : (
          <span />
        )}
        <BotonCompartir titulo={`${nombre} · ${ficha.organizacion}`} />
      </div>

      {/* La tarjeta noche: quién es, dónde está y de dónde salen sus puntos (decisión 190). Desde
          1024 px, el nombre y los números a la izquierda y los casilleros a la derecha. */}
      <section
        aria-labelledby="nombre-del-jugador"
        className="grid gap-7 rounded-superficie bg-noche px-5 py-6 text-white lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-end lg:gap-10 lg:px-9 lg:py-8"
      >
        <div className="flex flex-col gap-4">
          {ficha.categoria && (
            <span className="self-start rounded-full border border-borde-noche bg-noche-2 px-3 py-1 text-[13px] font-semibold">
              {ficha.categoria}
            </span>
          )}
          <h1 id="nombre-del-jugador" className="font-display text-[34px] leading-none font-semibold tracking-[-0.02em] lg:text-[52px]">
            {nombre}
          </h1>
          {ranking && (
            <div className="flex items-end gap-8 lg:gap-9">
              <div>
                <Numero className="text-[40px] leading-none font-medium lg:text-[56px]">{ranking.puntos}</Numero>
                <p className="mt-1.5 text-sm text-pizarra-400">{ranking.puntos === 1 ? 'punto' : 'puntos'}</p>
              </div>
              <div>
                <Numero className="text-[40px] leading-none font-medium text-lona lg:text-[56px]">{ranking.puesto}º</Numero>
                <p className="mt-1.5 text-sm text-pizarra-400">{ficha.categoria ? `en ${ficha.categoria}` : 'en el ranking'}</p>
              </div>
            </div>
          )}
        </div>
        {ranking && <PuntosPorTorneo ranking={ranking} sobreNoche />}
      </section>

      {/* Desde 1024 px, dos columnas (decisión 155); debajo, 'contents' deja las secciones como siempre. */}
      <div className="contents lg:grid lg:grid-cols-2 lg:items-start lg:gap-x-10">
        <div className="contents lg:flex lg:flex-col lg:gap-7">
          <Record record={ficha.record} />
          <TorneosDeLaFicha torneos={ficha.torneos} consuelo={ficha.nombreCuadroConsuelo} slug={slug} jugadorId={ficha.jugadorId} />
        </div>
        <div className="contents lg:flex lg:flex-col lg:gap-[22px]">
          {/* Sin torneos no hay partidos: con el aviso de Torneos alcanza. */}
          {ficha.torneos.length > 0 && <PartidosDeLaFicha partidos={ficha.partidos} consuelo={ficha.nombreCuadroConsuelo} />}

          {/* Con partidos hay con quién comparar; sin ellos, el botón llevaría a una lista vacía. */}
          {ficha.partidos.length > 0 && (
            <BotonLink variante="principal" to={`/c/${slug}/jugadores/${ficha.jugadorId}/cara-a-cara`}>
              Comparar con otro jugador
            </BotonLink>
          )}
          <p className="text-sm leading-[1.42] text-pizarra-500">Esta ficha es pública: no muestra el teléfono ni el email de nadie.</p>
        </div>
      </div>
    </>
  );
}

// Jugados, ganados y perdidos, en una sola franja con divisiones en lugar de tres tarjetas iguales
// (decisión 190). El W.O. no cuenta, porque no se jugó (decisión 073): se aclara para que no parezca
// que faltan partidos en la lista.
function Record({ record }: { record: RecordDelJugador }) {
  const numeros = [
    { valor: record.jugados, rotulo: 'jugados' },
    { valor: record.ganados, rotulo: 'ganados' },
    { valor: record.perdidos, rotulo: 'perdidos' },
  ];

  return (
    <div className="flex flex-col gap-2">
      <dl className="grid grid-cols-3 rounded-tarjeta border border-linea">
        {numeros.map(({ valor, rotulo }, i) => (
          <div key={rotulo} className={`flex flex-col gap-[3px] px-4 py-4 lg:px-5 ${i > 0 ? 'border-l border-linea-suave' : ''}`}>
            <dd>
              <Numero className="text-[28px] font-medium">{valor}</Numero>
            </dd>
            <dt className="text-sm text-pizarra-500">{rotulo}</dt>
          </div>
        ))}
      </dl>
      {record.walkovers > 0 && (
        <Nota>
          {record.walkovers === 1 ? (
            'Sin contar un W.O., que no se jugó.'
          ) : (
            <>
              Sin contar <Numero>{record.walkovers}</Numero> W.O., que no se jugaron.
            </>
          )}
        </Nota>
      )}
    </div>
  );
}

function Nota({ children }: { children: ReactNode }) {
  return <p className="text-[13px] text-pizarra-500">{children}</p>;
}
