import { calcularFormato, rutaDelTorneo, type TorneoPublico } from '@setpoint/shared';
import { EncabezadoPublico } from '../../components/EncabezadoPublico';
import { Esqueleto } from '../../components/Esqueleto';
import { BotonLink } from '../../components/Boton';
import { LinkDeVuelta } from '../../components/LinkDeVuelta';
import { ConCifras, Numero } from '../../components/Numero';
import { BotonCompartir } from '../cuadros/BotonCompartir';
import { ComoSeJuega } from '../torneo-publico/ComoSeJuega';
import { Cronograma } from '../torneo-publico/Cronograma';
import { listaConLugarLleno, lugaresLibres, textoDeInscripcion } from '../torneo-publico/convocatoria';
import { useTorneoPublico } from '../torneo-publico/useTorneoPublico';

// Lo que ve quien abre el link en vivo antes de que se confirme el sorteo (decisión 175): todavía
// no hay zonas, así que muestra el torneo que viene, con el cupo, cómo se juega y el cronograma.
// Cuando se confirma el sorteo, la página en vivo se vuelve a pedir y pasa sola a las zonas.
export function PreviaDelTorneo({ slug, id }: { slug: string; id: string }) {
  const torneo = useTorneoPublico(slug, id);
  const datos = torneo.data;

  return (
    <>
      <EncabezadoPublico
        organizacion={datos?.organizacion.nombre}
        slug={slug}
        detalle={datos?.categoria}
        rutaRanking={datos?.organizacion.usaRanking ? `/c/${slug}/ranking` : undefined}
        ancho="ancho"
      />
      <main className="mx-auto flex min-h-screen max-w-[480px] flex-col gap-5 px-4 pt-5 pb-7 md:min-h-0 lg:max-w-[1040px] lg:px-8 lg:pt-8">
        {torneo.isPending && <Esqueleto forma="lista" />}
        {torneo.error && (
          <>
            <LinkDeVuelta ruta={`/c/${slug}/torneos/${id}`}>El torneo</LinkDeVuelta>
            <p className="text-[15px] text-pizarra-700">
              Las zonas se publican cuando la organización confirma el sorteo. Volvé a mirar más adelante.
            </p>
          </>
        )}
        {datos && <Previa torneo={datos} slug={slug} />}
      </main>
    </>
  );
}

function Previa({ torneo, slug }: { torneo: TorneoPublico; slug: string }) {
  const abierta = torneo.inscripcion === 'abierta';
  const libres = lugaresLibres(torneo);
  const lista = listaConLugarLleno(torneo);
  const cuentas = calcularFormato({
    cantidadGrupos: torneo.cantidadGrupos,
    jugadoresPorGrupo: torneo.jugadoresPorGrupo,
    clasificanPorGrupo: torneo.clasificanPorGrupo,
    tieneComplementaria: torneo.tieneCuadroConsuelo,
    completarCampeonato: torneo.completarCampeonato,
    plazoGruposDias: torneo.plazoGruposDias,
    plazoPorRondaDias: torneo.plazoPorRondaDias,
    fechaInicio: torneo.fechaInicio,
  });
  const titulo = `${torneo.nombre} · ${torneo.categoria}`;

  return (
    <>
      <title>{`${titulo} · en vivo · ${torneo.organizacion.nombre}`}</title>
      <div className="flex flex-col gap-1.5">
        <LinkDeVuelta ruta={rutaDelTorneo(slug, torneo)}>El torneo</LinkDeVuelta>
        <div className="flex items-start justify-between gap-x-4">
          <h1 className="min-w-0 pt-0.5 text-[28px] font-display font-semibold tracking-[-0.02em]">
            <ConCifras>{titulo}</ConCifras>
          </h1>
          <BotonCompartir titulo={`${titulo} · ${torneo.organizacion.nombre}`} />
        </div>
      </div>

      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
        <section className="flex flex-col gap-[18px] rounded-superficie bg-noche px-5 py-[22px] text-white lg:px-8 lg:py-8">
          <h2 className="text-[22px] leading-[1.2] font-display font-semibold tracking-[-0.02em]">
            {abierta ? 'Las zonas se sortean cuando cierre la inscripción' : 'Las zonas se publican cuando la organización confirme el sorteo'}
          </h2>
          <div className="flex flex-col gap-[9px]">
            <p className="text-[15px] text-pizarra-400">
              <Numero className="text-white">{torneo.ocupados}</Numero> de <Numero className="text-white">{torneo.cupo}</Numero> inscriptos
            </p>
            <div className="flex gap-[3px]" aria-hidden>
              {torneo.ocupados > 0 && (
                <div className={`h-2 rounded-[2px] ${abierta ? 'bg-lona' : 'bg-pizarra-400'}`} style={{ flexGrow: torneo.ocupados }} />
              )}
              {libres > 0 && <div className="h-2 rounded-[2px] bg-borde-noche" style={{ flexGrow: libres }} />}
            </div>
          </div>
          {abierta && (libres > 0 || lista) && (
            <BotonLink
              variante="claro"
              grande
              to={`/c/${slug}/torneos/${torneo.id}/inscripcion`}
              className="w-full"
            >
              {textoDeInscripcion(torneo, !!lista)}
            </BotonLink>
          )}
        </section>
        <ComoSeJuega torneo={torneo} formato={cuentas} />
        <div className="lg:col-span-2">
          <Cronograma torneo={torneo} formato={cuentas} />
        </div>
      </div>
    </>
  );
}
