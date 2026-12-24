import { nombreCompleto, type FilaDelRankingDelTorneo, type Recorrido, type TorneoEnVivo } from '@setpoint/shared';
import { useEffect, useRef } from 'react';
import { BotonLink } from '../../components/Boton';
import { IconoBuscar, IconoCerrar, IconoFlecha } from '../../components/Iconos';
import { NombreJugador } from '../../components/NombreJugador';
import { Numero } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import { JugadorDelTorneo } from './JugadorDelTorneo';

// Alguien que se puede buscar. Sin puesto ni puntos si no está en el ranking de la categoría.
export type JugadorBuscable = { jugadorId: number; nombre: string; apellido: string } & Partial<
  Pick<FilaDelRankingDelTorneo, 'puesto' | 'puntos' | 'puestoAntes'>
>;

// Los que se muestran sin buscar, en la compu (en el celular, los primeros 3), y los de una búsqueda.
const PRIMEROS = 5;
const PRIMEROS_EN_EL_CELULAR = 3;
const RESULTADOS = 5;
// Hacia adentro: la lista se desliza y recortaría un contorno por fuera.
const foco = 'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-noche';

function notaDelRanking(torneo: TorneoEnVivo) {
  const ranking = torneo.terminado!.ranking!;
  switch (ranking.caso) {
    case 'con_cambios':
      return 'Las flechas dicen cuántos puestos subió o bajó cada uno con este torneo.';
    case 'no_suma':
      // El nombre del torneo sin la categoría, que ya está en el título de la tarjeta.
      return `${torneo.nombre.replace(` · ${torneo.categoria!.nombre}`, '')} no suma puntos: el ranking quedó como estaba.`;
    case 'de_hoy':
      return ranking.huboOtrosDespues ? 'Es el ranking de hoy: después de este torneo se jugaron otros.' : 'Es el ranking de hoy.';
    case 'sin_cerrar':
      return 'Los puntos de este torneo se suman cuando la organización lo cierre.';
  }
}

type Props = {
  torneo: TorneoEnVivo;
  slug: string;
  busqueda: string;
  // Lo que encontró lo escrito; null si todavía no alcanza para buscar.
  resultados: JugadorBuscable[] | null;
  elegido: JugadorBuscable | null;
  // Todos los que se pueden buscar, para listarlos cuando no hay ranking.
  jugadores: JugadorBuscable[];
  recorrido: Recorrido | null;
  alBuscar: (busqueda: string) => void;
  alElegir: (jugador: JugadorBuscable) => void;
};

// El ranking de la categoría al lado del marcador, con el buscador en la primera línea de la tabla
// (decisión 222). En un torneo sin ranking va solo el buscador y, en la compu, la lista de los que
// jugaron.
export function RankingDelTorneo({ torneo, slug, busqueda, resultados, elegido, jugadores, recorrido, alBuscar, alElegir }: Props) {
  const campo = useRef<HTMLInputElement>(null);
  const cruz = useRef<HTMLButtonElement>(null);
  // Al elegir desde una fila, su botón desaparece: el foco pasa a la cruz. No al campo, que en el
  // celular abriría el teclado.
  const eligioDeUnaFila = useRef(false);
  useEffect(() => {
    if (!eligioDeUnaFila.current) return;
    eligioDeUnaFila.current = false;
    cruz.current?.focus({ preventScroll: true });
  });
  const ranking = torneo.terminado!.ranking;
  const conFlechas = ranking?.caso === 'con_cambios';
  const borrar = () => {
    alBuscar('');
    campo.current?.focus();
  };
  const sinBuscar = !elegido && !resultados;
  // Sin buscar, los primeros del ranking. Sin ranking, en la compu, todos los que jugaron, que se
  // deslizan adentro de la tarjeta; en el celular queda solo el buscador.
  const filas = elegido ? [elegido] : resultados ? resultados.slice(0, RESULTADOS) : ranking ? ranking.filas.slice(0, PRIMEROS) : jugadores;
  const oculta = (i: number) => {
    if (!sinBuscar) return '';
    if (!ranking) return 'max-lg:hidden';
    return i >= PRIMEROS_EN_EL_CELULAR ? 'max-sm:hidden' : '';
  };
  const faltan = !elegido && resultados ? resultados.length - filas.length : 0;
  const titulo = ranking ? `El ranking de ${torneo.categoria!.nombre}` : 'Cómo le fue a cada uno';

  return (
    <Tarjeta className="flex flex-col gap-3 rounded-superficie! p-[18px] lg:p-6">
      <h2 className="text-xl font-semibold tracking-[-0.02em]">{titulo}</h2>

      <div className={`flex flex-1 flex-col ${ranking ? '' : 'lg:min-h-[320px]'}`}>
        <div className="grid h-12 shrink-0 grid-cols-[32px_minmax(0,1fr)_auto] items-center gap-x-1 border-b border-borde-campo pb-px focus-within:border-b-2 focus-within:border-noche focus-within:pb-0">
          <IconoBuscar className="size-4 text-pizarra-500" />
          <input
            ref={campo}
            type="text"
            aria-label="Buscá a un jugador"
            placeholder="Buscá a un jugador"
            autoComplete="off"
            enterKeyHint="search"
            value={busqueda}
            onChange={(e) => alBuscar(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && alBuscar('')}
            className="h-full w-full min-w-0 bg-transparent text-[15px] outline-none placeholder:text-pizarra-450"
          />
          {busqueda && (
            <button
              ref={cruz}
              type="button"
              aria-label="Borrar la búsqueda"
              onClick={borrar}
              className={`-mr-2.5 flex size-11 items-center justify-center rounded-control text-pizarra-500 hover:text-noche ${foco}`}
            >
              <IconoCerrar className="size-4" />
            </button>
          )}
        </div>

        {/* En la compu la tarjeta no cambia de alto al buscar: lo que no entra se desliza. */}
        {/* Con 8 px de aire a cada lado, para que el contorno del foco de una fila no le pise las cifras. */}
        <div className={`relative -mx-2 flex-1 ${ranking ? 'lg:min-h-[290px]' : ''}`}>
          <div className="px-2 lg:absolute lg:inset-0 lg:overflow-y-auto">
            <ul className="flex flex-col">
              {filas.map((fila, i) => (
                <li key={fila.jugadorId} className={`border-b border-linea-suave ${oculta(i)}`}>
                  <Fila
                    fila={fila}
                    conRanking={ranking !== null}
                    conFlechas={conFlechas}
                    alElegir={
                      elegido
                        ? undefined
                        : () => {
                            eligioDeUnaFila.current = true;
                            alElegir(fila);
                          }
                    }
                  />
                </li>
              ))}
            </ul>
            <div aria-live="polite">
              {elegido && <JugadorDelTorneo recorrido={recorrido} nombreCuadroConsuelo={torneo.nombreCuadroConsuelo} />}
              {!elegido && resultados?.length === 0 && (
                <p className="py-3 text-[15px] text-pizarra-500">
                  Nadie de {ranking ? torneo.categoria!.nombre : 'este torneo'} se llama así.
                </p>
              )}
              {faltan > 0 && (
                <p className="py-3 text-[15px] text-pizarra-500 sm:text-sm">
                  Hay <Numero>{faltan}</Numero> más. Escribí más para encontrarlo.
                </p>
              )}
            </div>
            {!elegido && !resultados && ranking && (
              <p className="pt-3 text-[15px] text-pizarra-500 sm:text-sm">{notaDelRanking(torneo)}</p>
            )}
          </div>
        </div>
      </div>

      {ranking && (
        <BotonLink to={`/c/${slug}/ranking?categoria=${torneo.categoria!.id}`} variante="principal" grande className="w-full">
          Ver el ranking completo
        </BotonLink>
      )}
    </Tarjeta>
  );
}

type PropsFila = { fila: JugadorBuscable; conRanking: boolean; conFlechas: boolean; alElegir?: () => void };

// Sin ranking no hay columnas de puesto ni de puntos: el nombre empieza donde empieza lo que se escribe.
function Fila({ fila, conRanking, conFlechas, alElegir }: PropsFila) {
  const subio = conFlechas && fila.puestoAntes != null && fila.puesto !== undefined ? fila.puestoAntes - fila.puesto : 0;
  const contenido = (
    <>
      {conRanking ? <Numero className="text-[15px] text-pizarra-500 sm:text-[13px]">{fila.puesto}</Numero> : <span />}
      <span className="min-w-0 text-[15px]">
        <NombreJugador jugador={fila} />
      </span>
      {conRanking && (
        <span className={`flex items-center justify-end gap-0.5 text-[15px] sm:text-[13px] ${subio > 0 ? 'text-noche' : 'text-pizarra-450'}`}>
          {subio !== 0 && (
            <>
              <IconoFlecha abajo={subio < 0} className="size-3" />
              <Numero aria-hidden="true">{Math.abs(subio)}</Numero>
              <span className="sr-only">
                {subio > 0 ? 'subió' : 'bajó'} {Math.abs(subio)} {Math.abs(subio) === 1 ? 'puesto' : 'puestos'}
              </span>
            </>
          )}
        </span>
      )}
      {conRanking && <Numero className="text-right text-[15px] font-semibold">{fila.puntos}</Numero>}
    </>
  );
  const columnas = conRanking ? 'grid-cols-[32px_minmax(0,1fr)_36px_48px]' : 'grid-cols-[32px_minmax(0,1fr)]';
  const grilla = `grid h-[49px] ${columnas} items-center gap-x-1 px-2 text-left sm:h-[43px]`;

  if (!alElegir) return <div className={`${grilla} -mx-2`}>{contenido}</div>;
  return (
    <button type="button" onClick={alElegir} title={`Ver cómo le fue a ${nombreCompleto(fila)}`} className={`${grilla} -mx-2 w-[calc(100%+16px)] rounded-control hover:bg-niebla ${foco}`}>
      {contenido}
    </button>
  );
}
