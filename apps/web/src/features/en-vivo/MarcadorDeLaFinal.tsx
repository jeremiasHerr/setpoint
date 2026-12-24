import {
  delConsuelo,
  marcadorDesde,
  nombreEnFrase,
  type CuadroEliminatorio,
  type JugadorDelCuadro,
  type PartidoDelCuadro,
} from '@setpoint/shared';
import type { CSSProperties } from 'react';
import { NombreJugador } from '../../components/NombreJugador';
import { ConCifras, Numero } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import { finalDe, ganadorDe } from '../cuadros/cuadro';
import { elDia, laHora } from './enVivo';

type Props = {
  cuadros: CuadroEliminatorio[];
  nombreCuadroConsuelo: string;
};

const elOtro = (partido: PartidoDelCuadro, jugador: JugadorDelCuadro) =>
  (partido.jugadorA?.jugadorId === jugador.jugadorId ? partido.jugadorB : partido.jugadorA)!;

// Con sets se dibujan las casillas; un W.O. y un abandono sin sets lo dicen en su lugar.
const sinSets = (partido: PartidoDelCuadro) => partido.estado === 'walkover' || partido.sets.length === 0;

// "La final se jugó el domingo 13 de diciembre a las 11:00 en el Club Alta Barda.", sin las partes
// que no se saben.
function cuandoYDonde(partido: PartidoDelCuadro) {
  const cuando = partido.fechaAcordada ? ` el ${elDia(partido.fechaAcordada)} a las ${laHora(partido.fechaAcordada)}` : '';
  const sede = partido.sede ? ` en ${/^club\b/i.test(partido.sede) ? 'el ' : ''}${partido.sede}` : '';
  return cuando || sede ? `La final se jugó${cuando}${sede}.` : null;
}

// Quién ganó el torneo, en la única tarjeta noche de la página (decisión 222): el campeón, el
// finalista y los games de cada set, con los ganados en lima.
export function MarcadorDeLaFinal({ cuadros, nombreCuadroConsuelo }: Props) {
  const principal = cuadros.find((c) => c.cuadro === 'campeonato');
  const final = principal && finalDe(principal);
  const campeon = ganadorDe(final);
  // Una final cancelada no tiene campeón: no hay nada que mostrar.
  if (!principal || !final || !campeon) return null;
  const finalista = elOtro(final, campeon);

  const semifinalistas = principal.partidos
    .filter((p) => p.ronda === principal.rondas - 1)
    .flatMap((p) => {
      const ganador = ganadorDe(p);
      return ganador ? [elOtro(p, ganador)] : [];
    });
  const consuelo = cuadros.find((c) => c.cuadro === 'complementaria');
  const finalDelConsuelo = consuelo && finalDe(consuelo);
  const campeonDelConsuelo = ganadorDe(finalDelConsuelo);
  const sinCasillas = sinSets(final);
  const jugada = final.estado === 'jugada' || (final.estado === 'abandono' && !sinCasillas);

  return (
    <Tarjeta variante="noche" className="flex flex-col gap-4 p-[18px]! sm:p-6! xl:p-10!">
      <Puesto rotulo="Campeón" jugador={campeon} final={final} sinCasillas={sinCasillas} campeon />
      <Puesto rotulo="Finalista" jugador={finalista} final={final} sinCasillas={sinCasillas} />

      {sinCasillas && (
        <p className="text-[17px] font-semibold">
          {final.estado === 'walkover' ? 'La final fue por W.O.' : 'La final terminó por abandono.'}
        </p>
      )}
      {jugada && cuandoYDonde(final) && (
        <p className="text-[15px] text-pizarra-400">
          <ConCifras>{cuandoYDonde(final)!}</ConCifras>
        </p>
      )}

      {(semifinalistas.length > 0 || campeonDelConsuelo) && (
        <div className="mt-auto flex flex-col gap-4 border-t border-borde-noche pt-4 sm:flex-row sm:gap-14 sm:pt-6">
          {semifinalistas.length > 0 && (
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[15px] text-pizarra-400 sm:text-sm">{semifinalistas.length > 1 ? 'Semifinalistas' : 'Semifinalista'}</span>
              <span className="text-[17px] font-semibold">{semifinalistas.map(nombreEnFrase).join(' y ')}</span>
            </div>
          )}
          {finalDelConsuelo && campeonDelConsuelo && (
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[15px] text-pizarra-400 sm:text-sm">Campeón {delConsuelo(nombreCuadroConsuelo)}</span>
              <span className="text-[17px] font-semibold">{nombreEnFrase(campeonDelConsuelo)}</span>
              <span className="text-[15px] text-pizarra-400 sm:text-sm">
                <ComoLeGano final={finalDelConsuelo} campeon={campeonDelConsuelo} />
              </span>
            </div>
          )}
        </div>
      )}
    </Tarjeta>
  );
}

// El marcador no se parte: en una columna angosta baja entero.
function ComoLeGano({ final, campeon }: { final: PartidoDelCuadro; campeon: JugadorDelCuadro }) {
  const rival = nombreEnFrase(elOtro(final, campeon));
  if (final.estado === 'walkover') return `le ganó a ${rival} por W.O.`;
  if (sinSets(final)) return `le ganó a ${rival} por abandono`;
  return (
    <>
      le ganó a {rival}{' '}
      <span className="whitespace-nowrap">
        <ConCifras>{marcadorDesde(final, campeon.jugadorId)}</ConCifras>
      </span>
    </>
  );
}

type PropsPuesto = { rotulo: string; jugador: JugadorDelCuadro; final: PartidoDelCuadro; sinCasillas: boolean; campeon?: boolean };

// Lo que ocupa por letra Funnel Display 600, en em, para achicar un apellido largo en el celular.
const ANCHO_POR_LETRA = 0.58;

// El tamaño en el que la palabra más larga del nombre entra en su lugar, sin partirse al medio.
const paraQueEntre = ({ nombre, apellido }: JugadorDelCuadro) => {
  const letras = Math.max(...`${nombre} ${apellido}`.split(/(?<=-)|\s+/).map((palabra) => palabra.length));
  return { '--entra': `${100 / (letras * ANCHO_POR_LETRA)}cqw` } as CSSProperties;
};

// Un jugador de la final con sus games. En el celular el apellido va en su propio renglón, y con tres
// sets el texto se achica lo necesario para que no lo empujen las casillas.
function Puesto({ rotulo, jugador, final, sinCasillas, campeon = false }: PropsPuesto) {
  const esA = final.jugadorA?.jugadorId === jugador.jugadorId;
  const tamano = campeon
    ? 'text-[min(34px,var(--entra))] text-white sm:text-[52px] xl:text-[76px]'
    : 'text-[min(22px,var(--entra))] text-pizarra-400 sm:text-[32px] xl:text-[44px]';

  return (
    <div className="flex items-center justify-between gap-3">
      <div className="@container flex min-w-0 flex-1 flex-col gap-1">
        <span className={`text-[15px] ${campeon ? 'font-medium text-white' : 'text-pizarra-400'}`}>{rotulo}</span>
        <p className={`flex min-w-0 flex-col font-display leading-[1.05] font-semibold tracking-[-0.02em] sm:flex-row sm:flex-wrap sm:gap-x-[0.25em] ${tamano}`} style={paraQueEntre(jugador)}>
          <span className="max-w-full min-w-0">
            {/* El relleno evita que el recorte de la línea se coma la cola de la g o la tilde de la Á. */}
            <NombreJugador jugador={{ nombre: jugador.nombre, apellido: '' }} className="-my-[0.14em] py-[0.14em]" />
          </span>
          <span className="max-w-full min-w-0 break-words">{jugador.apellido}</span>
        </p>
      </div>
      {!sinCasillas && (
        <ol aria-label={`Games de ${nombreEnFrase(jugador)} en cada set`} className="flex shrink-0 gap-[5px] xl:gap-2">
          {final.sets.map((set, i) => {
            const [propios, ajenos] = esA ? [set.gamesA, set.gamesB] : [set.gamesB, set.gamesA];
            const ganado = propios > ajenos;
            return (
              <li
                key={i}
                className={`flex h-[58px] w-[min(46px,11.7vw)] items-center justify-center rounded-control text-2xl font-semibold sm:h-16 sm:w-[60px] sm:text-3xl xl:h-[88px] xl:w-[84px] xl:text-[42px] ${
                  ganado ? 'bg-lona text-noche' : 'bg-noche-2 text-pizarra-400'
                }`}
              >
                <Numero>{propios}</Numero>
                {ganado && <span className="sr-only">, ganado</span>}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
