import type { TorneoEnVivo } from '@setpoint/shared';
import { useParams, useSearchParams } from 'react-router-dom';
import { Chip } from '../components/Chip';
import { EncabezadoPublico } from '../components/EncabezadoPublico';
import { LinkDeVuelta } from '../components/LinkDeVuelta';
import { BotonCompartir } from '../features/cuadros/BotonCompartir';
import { LosCuadros } from '../features/cuadros/LosCuadros';
import { LoProximo } from '../features/en-vivo/LoProximo';
import { CalendarioEnVivo } from '../features/en-vivo/CalendarioEnVivo';
import { useTorneoEnVivo } from '../features/en-vivo/useTorneoEnVivo';
import { PreviaDelTorneo } from '../features/en-vivo/PreviaDelTorneo';
import { ZonasEnVivo } from '../features/en-vivo/ZonasEnVivo';
import { TorneoTerminado } from '../features/en-vivo/TorneoTerminado';
import { elDia } from '../features/en-vivo/enVivo';
import { elDiaCorto } from '../features/torneos/texto';
import { ErrorApi } from '../lib/api';
import { Esqueleto } from '../components/Esqueleto';
import { ConCifras } from '../components/Numero';

type Pestana = 'zonas' | 'cuadros' | 'calendario';
const PESTANAS: { clave: Pestana; nombre: string }[] = [
  { clave: 'zonas', nombre: 'Zonas' },
  { clave: 'cuadros', nombre: 'Cuadros' },
  { clave: 'calendario', nombre: 'Calendario' },
];

function mensajeDeError(error: Error) {
  if (error instanceof ErrorApi && (error.codigo === 'ORGANIZACION_NO_ENCONTRADA' || error.codigo === 'TORNEO_NO_ENCONTRADO')) {
    return 'No encontramos ese torneo. Revisá el enlace.';
  }
  if (error instanceof ErrorApi && error.codigo === 'SIN_CONEXION') return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
  return 'No pudimos cargar el torneo. Probá de nuevo en unos minutos.';
}

// El torneo en vivo para cualquiera con el enlace, sin cuenta (F10): las zonas, los cuadros y el
// calendario, en pestañas de una sola página (decisión 069). Es el enlace que la organización
// comparte en el grupo. /cuadros abre la pestaña Cuadros, para no romper los enlaces ya compartidos.
// Con las finales jugadas pasa sola a mostrar cómo terminó (decisión 222), en la misma dirección.
export function EnVivoPage({ pestanaInicial }: { pestanaInicial?: Pestana }) {
  const { slug = '', id = '' } = useParams();
  const torneo = useTorneoEnVivo(slug, id);

  // Antes del sorteo no hay zonas: la previa del torneo (decisión 175). La consulta se repite cada
  // minuto, así que al confirmarse el sorteo la página pasa sola a las zonas.
  if (torneo.error instanceof ErrorApi && torneo.error.codigo === 'ZONAS_NO_GENERADAS' && !torneo.data) {
    return <PreviaDelTorneo slug={slug} id={id} />;
  }

  const datos = torneo.data;
  return (
    <>
    <EncabezadoPublico
      organizacion={datos?.organizacion}
      slug={slug}
      detalle={datos?.nombre}
      rutaRanking={
        datos?.usaRanking ? `/c/${slug}/ranking${datos.categoria ? `?categoria=${datos.categoria.id}` : ''}` : undefined
      }
      ancho="completo"
    />
    <main className="mx-auto flex min-h-screen max-w-[480px] flex-col gap-[18px] px-4 pt-5 pb-7 md:max-w-[960px] md:px-6 xl:max-w-none xl:px-[30px]">
      {torneo.isPending && <Esqueleto forma="lista" />}
      {/* Si falla una actualización, queda lo último que se cargó. */}
      {torneo.error && !torneo.data && <p className="text-[15px] text-pizarra-700">{mensajeDeError(torneo.error)}</p>}
      {torneo.data && <Contenido torneo={torneo.data} slug={slug} id={id} pestanaInicial={pestanaInicial} />}
    </main>
    </>
  );
}

function Contenido({ torneo, slug, id, pestanaInicial }: { torneo: TorneoEnVivo; slug: string; id: string; pestanaInicial?: Pestana }) {
  const [parametros, setParametros] = useSearchParams();
  const pedida = parametros.get('ver') as Pestana | null;
  // Sin pestaña pedida, abre donde está el torneo: en las zonas mientras se juegan, y en los
  // cuadros después.
  const pestana: Pestana =
    pedida && PESTANAS.some((p) => p.clave === pedida) ? pedida : (pestanaInicial ?? (torneo.hayCuadros ? 'cuadros' : 'zonas'));

  return (
    <>
      <title>{`${torneo.nombre}${torneo.terminado ? '' : ' · en vivo'} · ${torneo.organizacion}`}</title>
      <div className="flex flex-col gap-1.5">
        {/* Las páginas públicas no tienen menú: esta vuelve a la del torneo, que enlaza acá (decisión 084). */}
        <LinkDeVuelta ruta={`/c/${slug}/torneos/${id}`}>El torneo</LinkDeVuelta>
        {/* Desde 768, cuándo terminó va en la línea del título, o debajo si no entra; en el celular,
            debajo del título y del botón (decisión 222). */}
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5 md:flex-nowrap">
          <div className="contents md:flex md:min-w-0 md:flex-1 md:flex-wrap md:items-center md:gap-x-4 md:gap-y-1.5">
            <h1 className="min-w-0 flex-1 pt-0.5 text-[28px] font-display font-semibold tracking-[-0.02em] md:flex-none md:max-w-full">
              <ConCifras>{torneo.nombre}</ConCifras>
            </h1>
            {torneo.terminado && <CuandoTermino torneo={torneo} />}
          </div>
          <BotonCompartir titulo={`${torneo.nombre} · ${torneo.organizacion}`} />
        </div>
      </div>

      {torneo.terminado ? (
        <TorneoTerminado torneo={torneo} slug={slug} id={id} />
      ) : (
        <>
          <LoProximo torneo={torneo} slug={slug} id={id} />

          <div role="group" aria-label="Qué ver" className="flex flex-wrap gap-1.5">
            {PESTANAS.map(({ clave, nombre }) => (
              <Chip key={clave} activo={clave === pestana} onClick={() => setParametros({ ver: clave }, { replace: true })}>
                {nombre}
              </Chip>
            ))}
          </div>

          {pestana === 'zonas' && <ZonasEnVivo torneo={torneo} slug={slug} />}
          {pestana === 'cuadros' &&
            (torneo.hayCuadros ? (
              <LosCuadros slug={slug} torneoId={id} />
            ) : (
              <p className="text-[15px] text-pizarra-500">Los cuadros se arman cuando terminan las zonas. Volvé a mirar más adelante.</p>
            ))}
          {pestana === 'calendario' && <CalendarioEnVivo torneo={torneo} />}
        </>
      )}
    </>
  );
}

// La pastilla "terminado", solo con el torneo cerrado, y el día de la final. Sin fecha anotada, el
// del cierre.
function CuandoTermino({ torneo }: { torneo: TorneoEnVivo }) {
  const { cerrado, cerradoEn } = torneo.terminado!;
  const final = torneo.calendario.find((p) => p.cuadro === 'campeonato' && p.ronda === torneo.rondas.campeonato);
  const fecha = final?.fechaAcordada ?? cerradoEn;
  if (!cerrado && !fecha) return null;

  return (
    <div className="order-last flex basis-full flex-wrap items-center gap-x-3 gap-y-1 text-[15px] text-pizarra-500 md:order-none md:basis-auto md:pt-0.5">
      {cerrado && (
        <span className="inline-flex h-7 items-center gap-2 rounded-full bg-linea-suave px-3 font-medium text-pizarra-700 sm:text-[13px]">
          <span aria-hidden className="size-2.5 rounded-full bg-pizarra-700" />
          terminado
        </span>
      )}
      {fecha && (
        <>
          {/* En el celular, con el día abreviado. */}
          <span className="sm:hidden">
            <ConCifras>{`${elDiaCorto(fecha).split(' ')[0]} ${elDia(fecha).split(' ').slice(1).join(' ')}`}</ConCifras>
          </span>
          <span className="max-sm:hidden">
            <ConCifras>{`el ${elDia(fecha)}`}</ConCifras>
          </span>
        </>
      )}
    </div>
  );
}
