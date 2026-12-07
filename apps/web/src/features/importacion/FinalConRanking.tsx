import type { Importacion, ResultadoDeshacer } from '@setpoint/shared';
import type { ReactNode } from 'react';
import { Boton, BotonLink } from '../../components/Boton';
import { Esqueleto } from '../../components/Esqueleto';
import { Numero } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import { BotonCopiarLink } from '../inicio/BotonCopiarLink';
import { useRankingPublico } from '../ranking/useRankingPublico';
import { CompararConLaPlanilla } from './CompararConLaPlanilla';
import { DeshacerImportacion } from './DeshacerImportacion';
import { categoriasImportadas, categoriasSinPuntos, enElOrdenDelCalendario, resumenDelFinal } from './final';
import { ResumenDeLaImportacion } from './ResumenDeLaImportacion';

type Props = {
  slug: string;
  importacion: Importacion;
  // Al llegar desde Confirmar o Importar: las marcas del resumen se llenan.
  animar: boolean;
  alDeshacer: (resultado: ResultadoDeshacer) => void;
  alSubirOtro: () => void;
  // Lo que no se leyó por ser la misma planilla que otra, en una línea.
  avisos?: ReactNode;
  // Los torneos que creó, si el lote traía también las zonas de un torneo en curso.
  torneos?: ReactNode;
};

const cuantos = (n: number, uno: string, varios: string) => (
  <>
    <Numero>{n}</Numero> {n === 1 ? uno : varios}
  </>
);

// "Deshacer borra los 173 casilleros, los 36 jugadores nuevos y el torneo que creó." Solo lo que hay.
function loQueBorra(casilleros: number, nuevos: number, torneos: number) {
  const partes = [
    casilleros > 0 && <>{casilleros === 1 ? 'el casillero' : <>los {cuantos(casilleros, '', 'casilleros')}</>}</>,
    nuevos > 0 && <>{nuevos === 1 ? 'el jugador nuevo' : <>los {cuantos(nuevos, '', 'jugadores nuevos')}</>}</>,
    torneos > 0 && (torneos === 1 ? 'el torneo que creó' : <>los {cuantos(torneos, '', 'torneos que creó')}</>),
  ].filter((p) => p !== false);
  return partes.map((p, i) => (
    <span key={i}>
      {i > 0 && (i === partes.length - 1 ? ' y ' : ', ')}
      {p}
    </span>
  ));
}

// El final de una importación con puntos (decisión 208): qué entró, el ranking como quedó para compararlo
// con la planilla, el link para compartirlo y lo que sigue. Deshacer queda al final, a todo el ancho.
export function FinalConRanking({ slug, importacion, animar, alDeshacer, alSubirOtro, avisos, torneos }: Props) {
  const ranking = useRankingPublico(slug);
  const resumen = resumenDelFinal(importacion);
  const calendario = ranking.data?.torneosDelCalendario ?? [];
  const categorias = ranking.data ? categoriasImportadas(importacion, ranking.data) : [];
  const sinPuntos = ranking.data ? categoriasSinPuntos(ranking.data) : [];
  const yaEstaban = resumen.jugadores - resumen.nuevos;
  const direccion = `${window.location.host}/c/${slug}/ranking`;

  return (
    <main className="flex flex-col gap-4 px-4 pb-8 md:gap-[22px] md:px-7 md:pb-11">
      {avisos}
      <ResumenDeLaImportacion
        resumen={resumen}
        torneos={enElOrdenDelCalendario(resumen.torneos, calendario)}
        casilleros={importacion.movimientos}
        animar={animar}
      />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6">
        {ranking.data && categorias.length > 0 ? (
          <CompararConLaPlanilla categorias={categorias} torneosDelCalendario={calendario} />
        ) : ranking.isPending ? (
          <Tarjeta className="p-5">
            <Esqueleto forma="bloque" />
          </Tarjeta>
        ) : (
          <Tarjeta className="flex flex-col gap-1 p-5">
            <h2 className="text-[17px] font-semibold">Compará con tu planilla</h2>
            <p className="text-sm leading-normal text-pizarra-500">
              No pudimos cargar el ranking. Recargá la página, o miralo en el link del circuito.
            </p>
          </Tarjeta>
        )}

        <div className="flex flex-col gap-4 lg:gap-[18px]">
          <Tarjeta className="flex flex-col p-4 md:p-5">
            <h3 className="text-[17px] font-semibold">Compartí el ranking con el grupo</h3>
            <p className="mt-1 mb-3.5 text-sm leading-normal text-pizarra-500">Un link que se actualiza solo cada vez que cerrás un torneo.</p>
            <a
              href={`/c/${slug}/ranking`}
              target="_blank"
              rel="noopener"
              className="mb-2.5 flex h-11 items-center truncate rounded-control border border-linea bg-niebla px-[13px] text-sm text-noche underline-offset-[3px] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche"
            >
              <span className="truncate">{direccion}</span>
            </a>
            <BotonCopiarLink ruta="/ranking" variante="principal" texto="Copiar el link del ranking" className="h-12 w-full md:h-10" />
          </Tarjeta>

          <Tarjeta className="flex flex-col gap-3.5 p-4 md:px-5 md:py-[18px]">
            <h3 className="text-[17px] font-semibold">Lo que sigue</h3>
            {sinPuntos.length > 0 ? (
              <div className="flex flex-col items-start gap-[3px] border-t border-linea-suave pt-3.5">
                <b className="font-semibold">
                  {sinPuntos[0]} todavía no tiene puntos
                </b>
                <p className="mb-2 text-sm leading-normal text-pizarra-500">Si llevás su ranking en otra planilla, subila igual que esta.</p>
                <Boton onClick={alSubirOtro} className="w-full md:w-auto">
                  Importar la planilla de {sinPuntos[0]}
                </Boton>
              </div>
            ) : (
              <div className="flex flex-col items-start gap-[3px] border-t border-linea-suave pt-3.5">
                <b className="font-semibold">{resumen.nuevos > 0 ? 'Mirá a los nuevos en el padrón' : 'Revisá el padrón'}</b>
                <p className="mb-2 text-sm leading-normal text-pizarra-500">Con su email cargado, cada jugador sigue sus partidos.</p>
                <BotonLink to="/padron" className="w-full md:w-auto">
                  Ver los jugadores
                </BotonLink>
              </div>
            )}
            <div className="flex flex-col items-start gap-[3px] border-t border-linea-suave pt-3.5">
              <b className="font-semibold">Armá el próximo torneo</b>
              <p className="mb-2 text-sm leading-normal text-pizarra-500">
                Cuando se juegue, sus puntos reemplazan los del mismo torneo del año pasado.
              </p>
              <BotonLink to="/torneos/nuevo" className="w-full md:w-auto">
                Crear un torneo
              </BotonLink>
            </div>
          </Tarjeta>
        </div>
      </div>

      {torneos}

      <div className="flex flex-col items-start gap-3 rounded-tarjeta border border-linea bg-niebla p-4 md:flex-row md:items-center md:justify-between md:gap-6 md:px-5">
        <div className="flex flex-col gap-0.5">
          <b className="font-semibold">¿Algo no quedó bien?</b>
          <p className="text-sm leading-normal text-pizarra-500">
            Deshacer borra {loQueBorra(importacion.movimientos, resumen.nuevos, importacion.torneosCreados.length)}.
            {yaEstaban > 0 && (
              <>
                {' '}
                {yaEstaban === 1 ? (
                  'El que ya estaba queda como antes.'
                ) : (
                  <>
                    Los <Numero>{yaEstaban}</Numero> que ya estaban quedan como antes.
                  </>
                )}
              </>
            )}
          </p>
        </div>
        <DeshacerImportacion slug={slug} id={importacion.id} alDeshacer={alDeshacer} />
      </div>
    </main>
  );
}
