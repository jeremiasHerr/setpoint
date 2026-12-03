import type { Instancia, RankingDeLaFicha } from '@setpoint/shared';
import { Numero } from '../../components/Numero';
import { NOMBRE_DEL_PRINCIPAL } from '../cuadros/cuadro';
import { abreviarTorneo } from '../ranking/casilleros';

// La barra más alta mide 100 px; una sin puntos queda como una línea.
const ALTO_MAXIMO = 100;
const ALTO_MINIMO = 2;

const principal = NOMBRE_DEL_PRINCIPAL;

// Qué hizo para sumar esos puntos: "Los 75 de Invierno 26 son de haber llegado a la final del Campeonato".
const QUE_HIZO: Record<Instancia, string> = {
  campeon: `ganado el ${principal}`,
  finalista: `llegado a la final del ${principal}`,
  semifinalista: `llegado a semis del ${principal}`,
  cuartos: `llegado a cuartos del ${principal}`,
  octavos: `llegado a octavos del ${principal}`,
  participacion: 'jugado el torneo',
};

// "pri", "ver": la misma abreviatura que en la tabla del ranking.
const rotulo = abreviarTorneo;
const anioCorto = (anio: number) => String(anio).slice(-2);

// Una barra por torneo del calendario, con los puntos vigentes de cada casillero: se ve de un vistazo
// en qué torneo hizo su mejor resultado, que va en lima. sobreNoche: adentro de la tarjeta noche de
// la ficha (decisión 190), con las barras en borde-noche y los textos claros.
export function PuntosPorTorneo({ ranking, sobreNoche = false }: { ranking: RankingDeLaFicha; sobreNoche?: boolean }) {
  const { torneosDelCalendario, casilleros } = ranking;
  if (torneosDelCalendario.length === 0) return null;

  const barras = torneosDelCalendario.map((torneo) => ({
    torneo,
    casillero: casilleros.find((c) => c.etapaId === torneo.id) ?? null,
  }));
  const maximo = Math.max(0, ...casilleros.map((c) => c.puntos));
  // Con un empate en el mejor, el primero del calendario.
  const mejor = maximo > 0 ? barras.find((b) => b.casillero?.puntos === maximo) : undefined;
  const anios = [...new Set(casilleros.map((c) => c.anio))].sort();
  const alto = (puntos: number) => (maximo > 0 ? Math.max(ALTO_MINIMO, Math.round((puntos / maximo) * ALTO_MAXIMO)) : ALTO_MINIMO);

  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className={`text-[17px] font-semibold tracking-[-0.015em] ${sobreNoche ? 'text-white' : ''}`}>Puntos por torneo del calendario</h2>
        {anios.length > 0 && <Numero className={`shrink-0 text-xs ${sobreNoche ? 'text-pizarra-400' : 'text-pizarra-450'}`}>{anios.join(' · ')}</Numero>}
      </div>

      <ul
        className="grid h-[148px] items-end gap-2"
        style={{ gridTemplateColumns: `repeat(${barras.length}, minmax(0, 1fr))` }}
      >
        {barras.map(({ torneo, casillero }) => {
          const puntos = casillero?.puntos ?? 0;
          const esLaMejor = mejor?.torneo.id === torneo.id;
          return (
            <li
              key={torneo.id}
              title={casillero ? `${torneo.nombre} ${anioCorto(casillero.anio)}` : torneo.nombre}
              className="flex flex-col items-center gap-[7px]"
            >
              <Numero className={`text-[13px] ${esLaMejor ? 'font-semibold' : 'font-medium'} ${sobreNoche ? (esLaMejor ? 'text-lona' : puntos > 0 ? 'text-white' : 'text-pizarra-400') : puntos > 0 ? '' : 'text-pizarra-450'}`}>
                {puntos}
              </Numero>
              <div className={`w-full rounded-t-[5px] ${esLaMejor ? 'bg-lona' : sobreNoche ? 'bg-borde-noche' : 'bg-linea'}`} style={{ height: alto(puntos) }} />
              <span className={`text-[15px] leading-none ${sobreNoche ? (esLaMejor ? 'text-white' : 'text-pizarra-400') : esLaMejor ? 'text-noche' : 'text-pizarra-500'}`}>{rotulo(torneo.nombre)}</span>
            </li>
          );
        })}
      </ul>

      {/* Los importados de la planilla no dicen de qué instancia salieron: ahí no hay nada que explicar. */}
      {mejor?.casillero?.instancia && (
        <p className={`text-sm leading-[1.42] ${sobreNoche ? 'text-pizarra-400' : 'text-pizarra-500'}`}>
          Los <Numero>{mejor.casillero.puntos}</Numero> de {mejor.torneo.nombre} {anioCorto(mejor.casillero.anio)} son de haber{' '}
          {QUE_HIZO[mejor.casillero.instancia]}.
        </p>
      )}
    </section>
  );
}
