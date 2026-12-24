import {
  cortaDe,
  cruceEnPalabras,
  nombresEnFrase,
  type CaraACara,
  type FichaDelJugador,
  type JugadorDelCaraACara,
  type RivalDelJugador,
  type RivalesDelJugador,
  type Superficie,
} from '@setpoint/shared';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Chip } from '../components/Chip';
import { EncabezadoPublico } from '../components/EncabezadoPublico';
import { Esqueleto } from '../components/Esqueleto';
import { LinkDeVuelta } from '../components/LinkDeVuelta';
import { Numero } from '../components/Numero';
import { leerSesion } from '../features/auth/sesion';
import { EncabezadoDeJugadores } from '../features/ficha/EncabezadoDeJugadores';
import { PartidosDelCaraACara } from '../features/ficha/PartidosDelCaraACara';
import { useCaraACara, useRivales } from '../features/ficha/useCaraACara';
import { useFichaPublica } from '../features/ficha/useFichaPublica';
import { ErrorApi } from '../lib/api';
import { NombreJugador } from '../components/NombreJugador';

function mensajeDeError(error: Error) {
  if (error instanceof ErrorApi && (error.codigo === 'ORGANIZACION_NO_ENCONTRADA' || error.codigo === 'JUGADOR_NO_ENCONTRADO')) {
    return 'No encontramos a esos jugadores. Revisá el enlace.';
  }
  if (error instanceof ErrorApi && error.codigo === 'SIN_CONEXION') return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
  return 'No pudimos cargar la comparativa. Probá de nuevo en unos minutos.';
}

// El cara a cara entre dos jugadores para cualquiera con el enlace, sin cuenta (F18). Sin rival en la
// ruta, es la lista de con quiénes jugó el jugador, para elegir; con rival, el historial entre los dos.
// Vuelve a la ficha del jugador (decisión 102). Ningún dato de contacto. Quien administra el circuito
// la ve con su encabezado y las migas desde Jugadores, como la ficha (decisión 196).
export function CaraACaraPage() {
  const { slug = '', id = '', rivalId } = useParams();
  const rivales = useRivales(slug, id, rivalId === undefined);
  const cara = useCaraACara(slug, id, rivalId);
  // Para la tarjeta del jugador: viene de la ficha, así que casi siempre ya está en la caché.
  const ficha = useFichaPublica(slug, id);
  const consulta = rivalId === undefined ? rivales : cara;
  const sesion = leerSesion();
  const administra = sesion?.organizacion.slug === slug ? sesion : null;

  const contenido = (
    <>
      {consulta.isPending && <Esqueleto forma="lista" />}
      {consulta.error && (
        <>
          {!administra && <LinkDeVuelta ruta={`/c/${slug}/jugadores/${id}`}>Ficha</LinkDeVuelta>}
          <p className="text-[15px] text-pizarra-700">{mensajeDeError(consulta.error)}</p>
        </>
      )}
      {rivalId === undefined && rivales.data && (
        <ElegirRival datos={rivales.data} ficha={ficha.data} slug={slug} administra={administra !== null} />
      )}
      {cara.data && <Comparativa cara={cara.data} slug={slug} administra={administra !== null} />}
    </>
  );

  if (!administra) {
    return (
      <>
        <EncabezadoPublico organizacion={rivales.data?.organizacion ?? cara.data?.organizacion} slug={slug} ancho="ancho" />
        <main className="mx-auto flex min-h-screen max-w-[480px] flex-col gap-[22px] px-4 pt-5 pb-7 lg:max-w-[1040px] lg:px-8">
          {contenido}
        </main>
      </>
    );
  }

  // «Jugadores › el jugador › Cara a cara», y con un rival, «… › Cara a cara › el rival».
  const jugador = rivales.data ?? cara.data?.a ?? ficha.data;
  const nombre = jugador ? `${jugador.nombre} ${jugador.apellido}` : 'Ficha';
  const fichaDelJugador = { etiqueta: nombre, ruta: `/c/${slug}/jugadores/${id}` };
  const intermedias =
    rivalId === undefined ? [fichaDelJugador] : [fichaDelJugador, { etiqueta: 'Cara a cara', ruta: `/c/${slug}/jugadores/${id}/cara-a-cara` }];
  const aqui = rivalId === undefined ? 'Cara a cara' : cara.data ? `${cara.data.b.nombre} ${cara.data.b.apellido}` : 'Comparativa';

  return (
    <div className="min-h-screen bg-papel">
      <EncabezadoDeJugadores sesion={administra} intermedias={intermedias} aqui={aqui} />
      <main className="mx-auto flex max-w-[480px] flex-col gap-[22px] px-4 pt-6 pb-10 lg:max-w-[1180px] lg:px-8">{contenido}</main>
    </div>
  );
}

type PropsElegir = {
  datos: RivalesDelJugador;
  // La ficha, para los puntos y el puesto de la tarjeta. Sin ella todavía, la tarjeta va sin números.
  ficha: FichaDelJugador | undefined;
  slug: string;
  administra: boolean;
};

function ElegirRival({ datos, ficha, slug, administra }: PropsElegir) {
  const nombre = `${datos.nombre} ${datos.apellido}`;
  const ranking = ficha?.ranking ?? null;
  return (
    <>
      <title>{`Comparar a ${nombre} · ${datos.organizacion}`}</title>
      {/* Quien administra ya tiene las migas para volver a la ficha. */}
      {!administra && <LinkDeVuelta ruta={`/c/${slug}/jugadores/${datos.jugadorId}`}>{nombre}</LinkDeVuelta>}

      {/* La tarjeta noche de la ficha (decisión 190), con la pregunta como título: de quién se parte
          y dónde está, para leer cada cruce de abajo. */}
      <section
        aria-labelledby="titulo-comparar"
        className="grid gap-6 rounded-superficie bg-noche px-5 py-6 text-white lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-10 lg:px-9 lg:py-8"
      >
        <div className="flex flex-col gap-3">
          {ficha?.categoria && (
            <span className="self-start rounded-full border border-borde-noche bg-noche-2 px-3 py-1 text-[13px] font-semibold">
              {ficha.categoria}
            </span>
          )}
          <h1 id="titulo-comparar" className="font-display text-[30px] leading-[1.05] font-semibold tracking-[-0.02em] lg:text-[44px]">
            ¿Contra quién comparamos a {datos.nombre}?
          </h1>
          <p className="max-w-[60ch] text-[15px] text-pizarra-400">
            {datos.rivales.length === 0
              ? 'Todavía no jugó contra nadie del circuito.'
              : `${datos.rivales.length === 1 ? 'Ya jugó contra un rival' : `Ya jugó contra ${datos.rivales.length} rivales`}. Al lado de cada uno, cómo le fue a ${datos.nombre}: ganados y perdidos.`}
          </p>
        </div>
        {ranking && (
          <div className="flex items-end gap-8">
            <div>
              <Numero className="text-[36px] leading-none font-medium lg:text-[48px]">{ranking.puntos}</Numero>
              <p className="mt-1.5 text-sm text-pizarra-400">{ranking.puntos === 1 ? 'punto' : 'puntos'}</p>
            </div>
            <div>
              <Numero className="text-[36px] leading-none font-medium text-lona lg:text-[48px]">{ranking.puesto}º</Numero>
              <p className="mt-1.5 text-sm text-pizarra-400">{ficha?.categoria ? `en ${ficha.categoria}` : 'en el ranking'}</p>
            </div>
          </div>
        )}
      </section>

      {datos.rivales.length === 0 ? (
        <p className="text-[15px] text-pizarra-700">Cuando juegue su primer partido, vas a poder compararlo con su rival desde acá.</p>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {datos.rivales.map((rival) => (
            <li key={rival.jugadorId} className="min-w-0">
              <FilaDelRival rival={rival} nombre={datos.nombre} ruta={`/c/${slug}/jugadores/${datos.jugadorId}/cara-a-cara/${rival.jugadorId}`} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// Un rival: quién es y cómo va el cruce, con los ganados del jugador primero. Quién lleva la ventaja
// va en palabras, no solo en el número; el W.O. no cuenta, como en el resumen.
function FilaDelRival({ rival, nombre, ruta }: { rival: RivalDelJugador; nombre: string; ruta: string }) {
  const { ganados, perdidos, partidos } = rival;
  const ventaja =
    ganados + perdidos === 0 ? (partidos === 1 ? 'Solo un W.O.' : 'Solo W.O.') : ganados > perdidos ? `Va ganando ${nombre}` : ganados < perdidos ? `Va ganando ${rival.nombre}` : 'Parejos';

  return (
    <Link
      to={ruta}
      className="grid min-h-[76px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 rounded-tarjeta border border-linea px-4 py-3 hover:border-noche focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche lg:px-5"
    >
      <span className="flex min-w-0 flex-col gap-1">
        <NombreJugador jugador={rival} className="text-[17px] font-semibold" />
        <span className="text-[13px] text-pizarra-500">
          {rival.categoria && `${rival.categoria} · `}
          <Numero>{partidos}</Numero> {partidos === 1 ? 'partido' : 'partidos'}
        </span>
      </span>
      <span className="flex flex-col items-end gap-1">
        <span className="sr-only">
          {ganados} {ganados === 1 ? 'ganado' : 'ganados'} y {perdidos} {perdidos === 1 ? 'perdido' : 'perdidos'}.
        </span>
        <Numero aria-hidden className="text-[26px] leading-none font-medium">
          <span className={ganados > perdidos ? 'text-noche' : 'text-pizarra-500'}>{ganados}</span>
          <span className="px-1 text-pizarra-400">-</span>
          <span className={perdidos > ganados ? 'text-noche' : 'text-pizarra-500'}>{perdidos}</span>
        </Numero>
        <span className="text-xs text-pizarra-500">{ventaja}</span>
      </span>
    </Link>
  );
}

function Lado({ jugador, derecha }: { jugador: JugadorDelCaraACara; derecha?: boolean }) {
  return (
    <div className={`flex min-w-0 flex-col gap-1 ${derecha ? 'items-end text-right' : ''}`}>
      <span className="text-[19px] leading-[1.15] font-semibold break-words text-white lg:font-display lg:text-[28px]">
        {jugador.nombre}
        <br />
        {jugador.apellido}
      </span>
      {jugador.puesto !== null && (
        <span className="text-xs text-pizarra-400">
          <Numero>{jugador.puesto}º</Numero> · <Numero>{jugador.puntos}</Numero> {jugador.puntos === 1 ? 'punto' : 'puntos'}
        </span>
      )}
    </div>
  );
}

const conMayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1);

function Comparativa({ cara, slug, administra }: { cara: CaraACara; slug: string; administra: boolean }) {
  const { a, b, resumen } = cara;
  // El filtro solo achica la lista: el panel sigue mostrando el cruce de todas las canchas.
  const [superficie, setSuperficie] = useState<Superficie | null>(null);
  const partidos = superficie ? cara.partidos.filter((p) => p.superficie === superficie) : cara.partidos;
  const [nombreA, nombreB] = nombresEnFrase(a, b);
  const titulo = `${nombreA} y ${nombreB}`;
  const { jugados, ganadosA, ganadosB, walkovers } = resumen;
  // Quien lidera va en verde sobre el panel; con el cruce igualado, nadie.
  const color = (propios: number, ajenos: number) => (propios > ajenos ? 'text-lona-borde' : 'text-white');

  // En la compu, el ancho de una lectura: el panel y los marcadores no ganan nada estirados.
  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-[18px]">
      <title>{`${titulo} · ${cara.organizacion}`}</title>
      {/* Quien administra ya tiene las migas para volver a la ficha. */}
      {!administra && (
        <LinkDeVuelta ruta={`/c/${slug}/jugadores/${a.jugadorId}`}>
          {a.nombre} {a.apellido}
        </LinkDeVuelta>
      )}
      <h1 className="sr-only">Cara a cara de {titulo}</h1>

      <section aria-label="Resumen" className="flex flex-col gap-5 rounded-superficie bg-noche px-[18px] py-6 lg:gap-6 lg:px-9 lg:py-8">
        <p className="text-sm text-pizarra-400">
          {jugados === 0 ? 'Todavía no se jugaron' : jugados === 1 ? 'Se jugaron una vez' : `Se jugaron ${jugados} veces`}
        </p>
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-x-3">
          <Lado jugador={a} />
          <Numero className="flex items-baseline gap-1.5 text-[34px] font-medium tracking-[-0.02em] lg:text-[52px]">
            <span className={color(ganadosA, ganadosB)}>{ganadosA}</span>
            <span className="text-pizarra-400">-</span>
            <span className={color(ganadosB, ganadosA)}>{ganadosB}</span>
          </Numero>
          <Lado jugador={b} derecha />
        </div>
      </section>

      {walkovers > 0 && (
        <p className="text-[13px] text-pizarra-500">
          {walkovers === 1 ? (
            'Sin contar un W.O., que no se jugó.'
          ) : (
            <>
              Sin contar <Numero>{walkovers}</Numero> W.O., que no se jugaron.
            </>
          )}
        </p>
      )}

      <section className="flex flex-col gap-2.5">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em]">Partidos</h2>
        {/* Solo las superficies en las que jugaron: sin el dato del club, no hay filtro (decisión 126). */}
        {cara.porSuperficie.length > 0 && (
          <div role="group" aria-label="Filtrar por superficie" className="flex flex-wrap gap-2">
            <Chip activo={superficie === null} onClick={() => setSuperficie(null)}>
              Todas
            </Chip>
            {cara.porSuperficie.map((cruce) => (
              <Chip key={cruce.superficie} activo={superficie === cruce.superficie} onClick={() => setSuperficie(cruce.superficie)}>
                {conMayuscula(cortaDe(cruce.superficie))}
              </Chip>
            ))}
          </div>
        )}
        {cara.partidos.length === 0 ? (
          <p className="text-[15px] text-pizarra-500">Todavía no hay partidos con resultado entre los dos.</p>
        ) : (
          <PartidosDelCaraACara partidos={partidos} nombreA={nombreA} nombreB={nombreB} consuelo={cara.nombreCuadroConsuelo} />
        )}
      </section>

      {cara.porSuperficie.length > 0 && (
        <p className="max-w-[60ch] text-[15px] leading-[1.45] text-pizarra-700">
          {cruceEnPalabras(cara.porSuperficie, nombreA, nombreB)}
        </p>
      )}

      <Link
        to={`/c/${slug}/jugadores/${a.jugadorId}/cara-a-cara`}
        className="self-start text-sm font-medium text-noche underline underline-offset-[3px] hover:text-pizarra-500"
      >
        Comparar a {a.nombre} con otro jugador
      </Link>
      <p className="text-sm leading-[1.42] text-pizarra-500">Ninguna pantalla pública muestra datos de contacto.</p>
    </div>
  );
}
