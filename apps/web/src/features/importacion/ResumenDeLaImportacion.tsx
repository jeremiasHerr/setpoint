import type { ReactNode } from 'react';
import { MARCA, type EstadoDeMarca } from '../../components/marcas';
import { Numero } from '../../components/Numero';
import { abreviarTorneo } from '../ranking/casilleros';
import type { ResumenDelFinal } from './final';

type Props = {
  resumen: ResumenDelFinal;
  // Los torneos del calendario de la planilla, en el orden del circuito.
  torneos: string[];
  // Los casilleros que cargó la importación y siguen en el ranking.
  casilleros: number;
  // Al llegar desde Confirmar, las marcas se llenan; al volver a la página, aparecen quietas.
  animar: boolean;
};

// La llegada dura poco más de medio segundo, haya los jugadores que haya.
const LLEGADA_MS = 520;

// El punto de la leyenda, sobre noche: el color de su marca, sin borde.
function Punto({ estado }: { estado: EstadoDeMarca }) {
  return <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${MARCA[estado]}`} />;
}

// Un grupo de marcas, una por jugador, con su cuenta debajo. Crece con la cantidad, como los tramos de una
// barra de marcas (design.md §6).
function Grupo({ cantidad, estado, desde, paso, animar, total, children }: {
  cantidad: number;
  estado: EstadoDeMarca;
  desde: number;
  paso: number;
  animar: boolean;
  total: number;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-2 not-first:items-end" style={{ flex: `${cantidad} 1 0` }}>
      <div
        aria-hidden="true"
        className={`grid w-full ${total > 40 ? 'gap-px' : 'gap-0.5 md:gap-[3px]'}`}
        style={{ gridTemplateColumns: `repeat(${cantidad}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: cantidad }, (_, i) => (
          <span
            key={i}
            className={`h-9 origin-bottom rounded-[2px] md:h-11 md:rounded-[3px] ${MARCA[estado]} ${animar ? 'motion-safe:animate-marca-llena' : ''}`}
            style={animar ? { animationDelay: `${Math.round((desde + i) * paso)}ms` } : undefined}
          />
        ))}
      </div>
      <p className="flex min-w-max items-center gap-[7px] text-sm text-pizarra-400">{children}</p>
    </div>
  );
}

// El resumen del final de una importación con puntos (decisión 208), en la tarjeta noche de la pantalla
// (design.md §6), escrita aparte porque va más ancha y más alta que la de siempre:
// cuántos jugadores entraron, una marca por cada uno (lima los nuevos, pizarra los que ya estaban), y
// lo que se armó con ellos.
export function ResumenDeLaImportacion({ resumen, torneos, casilleros, animar }: Props) {
  const { jugadores, nuevos, solos } = resumen;
  const yaEstaban = jugadores - nuevos;
  const revisados = jugadores - solos;
  const paso = Math.min(13, LLEGADA_MS / Math.max(1, jugadores));

  return (
    <section aria-label="Lo que se importó" className="flex flex-col gap-5 rounded-superficie bg-noche p-5 text-white md:gap-6 md:px-7 md:pt-[26px] md:pb-6">
      <div className="grid gap-5 md:grid-cols-[270px_minmax(0,1fr)] md:items-end md:gap-11">
        <div className="flex flex-col">
          <Numero className="text-[56px] font-medium leading-[0.92] tracking-[-0.045em] md:text-[68px]">{jugadores}</Numero>
          <strong className="mt-3 text-[17px] font-semibold">{jugadores === 1 ? 'jugador, con sus puntos' : 'jugadores, con sus puntos'}</strong>
          <span className="mt-0.5 text-sm text-pizarra-400">
            {revisados === 0 ? (
              jugadores === 1 ? 'Entró solo, porque coincidía con la planilla' : 'Entraron todos solos, porque coincidían con la planilla'
            ) : solos === 0 ? (
              jugadores === 1 ? 'Lo revisaste vos' : 'Los revisaste vos'
            ) : (
              <>
                <Numero className="text-white">{solos}</Numero> {solos === 1 ? 'entró solo' : 'entraron solos'} y{' '}
                <Numero className="text-white">{revisados}</Numero> {revisados === 1 ? 'lo revisaste vos' : 'los revisaste vos'}
              </>
            )}
          </span>
        </div>
        <div className="flex items-start gap-2.5 md:gap-[18px]">
          {nuevos > 0 && (
            <Grupo cantidad={nuevos} estado="nuevo" desde={0} paso={paso} animar={animar} total={jugadores}>
              <Punto estado="nuevo" />
              <Numero className="text-[15px] text-white">{nuevos}</Numero>
              <span>
                {nuevos === 1 ? 'nuevo' : 'nuevos'}
                <span className="hidden md:inline"> en el padrón</span>
              </span>
            </Grupo>
          )}
          {yaEstaban > 0 && (
            <Grupo cantidad={yaEstaban} estado="ya-estaba" desde={nuevos} paso={paso} animar={animar} total={jugadores}>
              <Punto estado="ya-estaba" />
              <Numero className="text-[15px] text-white">{yaEstaban}</Numero>
              <span>{yaEstaban === 1 ? 'ya estaba' : 'ya estaban'}</span>
            </Grupo>
          )}
        </div>
      </div>

      <dl className="grid border-t border-borde-noche md:grid-cols-3">
        <div className="flex flex-wrap content-start items-center gap-x-2.5 gap-y-1.5 py-3.5 md:pt-4 md:pb-0">
          <dt className="contents">
            <Numero className="text-2xl leading-none font-medium">{torneos.length}</Numero>
            <span className="text-[15px]">{torneos.length === 1 ? 'torneo del calendario' : 'torneos del calendario'}</span>
          </dt>
          {torneos.length <= 6 && (
            <dd className="flex gap-[5px]">
              {torneos.map((t) => (
                <span key={t} title={t} className="inline-flex h-6 items-center rounded-full border border-borde-noche px-[9px] text-[12.5px]">
                  {abreviarTorneo(t)}
                </span>
              ))}
            </dd>
          )}
          <dd className="hidden basis-full text-[13.5px] text-pizarra-400 md:block">Salieron de los encabezados de la planilla.</dd>
        </div>
        <div className="flex flex-wrap content-start items-center gap-x-2.5 gap-y-1.5 border-t border-borde-noche py-3.5 md:border-t-0 md:border-l md:px-6 md:pt-4 md:pb-0">
          <dt className="contents">
            <Numero className="text-2xl leading-none font-medium">{casilleros}</Numero>
            <span className="text-[15px]">{casilleros === 1 ? 'casillero con puntos' : 'casilleros con puntos'}</span>
          </dt>
          <dd className="hidden basis-full text-[13.5px] text-pizarra-400 md:block">Cada uno se controló contra la planilla.</dd>
        </div>
        <div className="flex flex-wrap content-start items-center gap-x-2.5 gap-y-1.5 border-t border-borde-noche pt-3.5 md:border-t-0 md:border-l md:px-6 md:pt-4">
          <dt className="contents">
            {/* El interruptor de Tu circuito, quieto: dice el estado, no se toca acá. */}
            <span aria-hidden="true" className="flex h-6 w-10 shrink-0 items-center justify-end rounded-full bg-lona p-[3px]">
              <span className="size-[18px] rounded-full bg-noche" />
            </span>
            <span className="text-[15px]">Ranking encendido</span>
          </dt>
          <dd className="hidden basis-full text-[13.5px] text-pizarra-400 md:block">Ya se ve en el link público del circuito.</dd>
        </div>
      </dl>
    </section>
  );
}
