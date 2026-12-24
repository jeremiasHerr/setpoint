import { nombreEnFrase, type CuadroEliminatorio } from '@setpoint/shared';
import { ConCifras, Numero } from '../../components/Numero';
import {
  nombreDelCuadro,
  destacadoDe,
  finalDe,
  ganadorDe,
  lugaresDeLaRonda,
  partidosJugados,
  rotuloDeRonda,
  rotuloDelPaseDirecto,
  type LugarDelCuadro,
} from './cuadro';
import { TarjetaPaseDirecto, TarjetaPartido, type Eleccion, type Historial } from './TarjetaPartido';

// Medidas del cuadro de design.md §6: tarjetas de 190 y, entre columnas, 17 de codo y 17 de conector.
const ANCHO_TARJETA = 190;
const SEPARACION = 34;
const ALTO_POR_LUGAR = 74;
// En un torneo terminado, con los sets y el día: lo mínimo y lo máximo de cada columna (decisión 222).
const MINIMO_DEL_HISTORIAL = 245;
const MAXIMO_DEL_HISTORIAL = 440;

// Nombre del cuadro y cuántos partidos van; terminado, quién lo ganó. El principal lleva el punto
// verde y la regla noche.
export function EncabezadoDelCuadro({
  cuadro,
  consuelo,
  terminado = false,
}: {
  cuadro: CuadroEliminatorio;
  consuelo: string;
  terminado?: boolean;
}) {
  const principal = cuadro.cuadro === 'campeonato';
  const ganador = terminado ? ganadorDe(finalDe(cuadro)) : null;
  return (
    <div className={`flex items-center justify-between gap-3 border-b-2 pb-3 ${principal ? 'border-noche' : 'border-linea'}`}>
      <div className="flex items-center gap-2.5">
        <span className={`size-[9px] rounded-full ${principal ? 'bg-lona-texto' : 'bg-linea'}`} />
        <h2 className="text-xl font-semibold tracking-[-0.025em]">{nombreDelCuadro(cuadro.cuadro, consuelo)}</h2>
      </div>
      <span className="text-[13px] text-pizarra-500">
        {terminado ? (
          ganador && `ganó ${nombreEnFrase(ganador)}`
        ) : (
          <>
            <Numero>{partidosJugados(cuadro)}</Numero> de <Numero>{cuadro.partidos.length}</Numero> jugados
          </>
        )}
      </span>
    </div>
  );
}

type PropsCuadro = {
  cuadro: CuadroEliminatorio;
  consuelo: string;
  eleccion?: Eleccion;
  // Las columnas se reparten el ancho disponible en lugar de medir 190, y cada tarjeta muestra el
  // nombre completo y el marcador set por set (decisión 161). Para cuadros de pocas rondas.
  repartido?: boolean;
  // Con el torneo terminado (decisión 222).
  historial?: Historial;
  sinTitulo?: boolean;
};

// El cuadro completo, una columna por ronda. Las columnas tienen todas la misma altura y cada par
// de lugares se reparte con space-around: así cada partido queda a la altura de los dos que lo
// alimentan, y los codos son bordes de 1px (design.md §12).
// Con eleccion, tocar un partido lo elige (Cargar resultado) en vez de abrir su marcador.
export function CuadroCompleto({ cuadro, consuelo, eleccion, repartido = false, historial, sinTitulo = false }: PropsCuadro) {
  const rondas = Array.from({ length: cuadro.rondas }, (_, i) => i + 1);
  const minimo = historial ? MINIMO_DEL_HISTORIAL : 0;
  const columnas = {
    gridTemplateColumns: repartido ? `repeat(${cuadro.rondas}, minmax(${minimo}px, 1fr))` : `repeat(${cuadro.rondas}, ${ANCHO_TARJETA}px)`,
    columnGap: SEPARACION,
  };
  const alto = Math.max(2 ** (cuadro.rondas - 1) * ALTO_POR_LUGAR, historial ? 64 : 150);
  const anchoCon = (columna: number) => cuadro.rondas * columna + (cuadro.rondas - 1) * SEPARACION;
  // En el historial, si las columnas no entran, el cuadro se desliza; con pocas rondas no se estiran.
  const ancho = historial
    ? { minWidth: anchoCon(MINIMO_DEL_HISTORIAL), maxWidth: anchoCon(MAXIMO_DEL_HISTORIAL) }
    : repartido
      ? undefined
      : { width: anchoCon(ANCHO_TARJETA) };

  return (
    <section className={`flex flex-col gap-4 ${repartido && !historial ? 'min-w-0' : ''}`} style={ancho}>
      {!sinTitulo && <EncabezadoDelCuadro cuadro={cuadro} consuelo={consuelo} terminado={historial !== undefined} />}

      <div className="grid" style={columnas}>
        {rondas.map((ronda) => (
          <ConCifras key={ronda} className="text-xs text-pizarra-500">
            {rotuloDeRonda(ronda, cuadro.rondas)}
          </ConCifras>
        ))}
      </div>

      <div className="grid" style={columnas}>
        {rondas.map((ronda) => {
          const lugares = lugaresDeLaRonda(cuadro, ronda);
          if (lugares.length === 1) {
            return (
              <div key={ronda} className="flex flex-col justify-center" style={{ height: alto }}>
                <Lugar lugar={lugares[0]} ronda={ronda} cuadro={cuadro} eleccion={eleccion} completo={repartido} historial={historial} />
              </div>
            );
          }
          const pares = Array.from({ length: lugares.length / 2 }, (_, i) => [lugares[2 * i], lugares[2 * i + 1]] as const);
          return (
            <div key={ronda} className="flex flex-col" style={{ height: alto }}>
              {pares.map(([arriba, abajo], i) => (
                <div key={i} className={`relative flex flex-1 flex-col justify-around ${codo(arriba !== null, abajo !== null)}`}>
                  <Lugar lugar={arriba} ronda={ronda} cuadro={cuadro} eleccion={eleccion} completo={repartido} historial={historial} />
                  <Lugar lugar={abajo} ronda={ronda} cuadro={cuadro} eleccion={eleccion} completo={repartido} historial={historial} />
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}

const CODO = "after:absolute after:-right-[17px] after:w-[17px] after:border-linea after:content-['']";

// El codo que une un par con el partido siguiente. Un bye también tiene su tarjeta, así que el codo
// sale de un solo lado únicamente si no se supo quién pasó directo.
function codo(hayArriba: boolean, hayAbajo: boolean) {
  if (hayArriba && hayAbajo) return `${CODO} after:inset-y-1/4 after:rounded-r-lg after:border-y after:border-r`;
  if (hayArriba) return `${CODO} after:top-1/4 after:bottom-1/2 after:rounded-tr-lg after:border-t after:border-r`;
  if (hayAbajo) return `${CODO} after:top-1/2 after:bottom-1/4 after:rounded-br-lg after:border-b after:border-r`;
  return '';
}

type PropsLugar = {
  lugar: LugarDelCuadro;
  ronda: number;
  cuadro: CuadroEliminatorio;
  eleccion?: Eleccion;
  completo: boolean;
  historial?: Historial;
};

// Un lugar del cuadro: un partido o quien pasa directo. Desde la segunda ronda, cada partido lleva
// el conector que llega del codo.
function Lugar({ lugar, ronda, cuadro, eleccion, completo, historial }: PropsLugar) {
  if (!lugar) return <div className="h-16" aria-hidden />;
  if (lugar.tipo === 'pase') return <TarjetaPaseDirecto jugador={lugar.jugador} rotulo={rotuloDelPaseDirecto(cuadro.rondas)} className="w-full" />;
  const conector =
    ronda > 1 ? "before:absolute before:top-1/2 before:-left-[17px] before:h-px before:w-[17px] before:bg-linea before:content-['']" : '';
  return (
    <div className={`relative ${conector}`}>
      <TarjetaPartido
        partido={lugar.partido}
        destacado={destacadoDe(lugar.partido, cuadro)}
        eleccion={eleccion}
        completo={completo}
        historial={historial}
        className="w-full"
      />
    </div>
  );
}
