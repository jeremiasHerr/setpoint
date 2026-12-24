import type { JugadorDelCuadro, PartidoDelCuadro } from '@setpoint/shared';
import { useState } from 'react';
import { ConCifras, Numero } from '../../components/Numero';
import { cuandoSeJuega, diaDelPartido, gamesPorSet, marcadorDelLado, tieneResultado, type Destacado } from './cuadro';
import { NombreJugador } from '../../components/NombreJugador';

// Para elegir un partido desde el cuadro (Cargar resultado): tocarlo lo elige en vez de abrirlo.
export type Eleccion = {
  elegido?: number;
  alElegir: (partido: PartidoDelCuadro) => void;
};

// Con el torneo terminado (decisión 222) el cuadro es el historial: cada tarjeta muestra los sets y el
// día, y no se toca. En el celular el texto es más grande.
export type Historial = {
  // Si algún partido del torneo tiene fecha. Sin ninguna, no hay columna del día.
  conDia: boolean;
  // Los que llevan borde noche: los del jugador elegido o, sin elegir a nadie, la final del principal.
  marcados: Set<number>;
  jugadorId?: number;
};

type Props = {
  partido: PartidoDelCuadro;
  destacado?: Destacado;
  eleccion?: Eleccion;
  // Con lugar de sobra: el marcador set por set, sin tener que tocarla (decisión 161).
  completo?: boolean;
  historial?: Historial;
  className?: string;
};

// Un partido del cuadro: dos filas con el resultado en sets (design.md §6). Al tocarlo, cada fila
// muestra los games de cada set.
export function TarjetaPartido({ partido, destacado, eleccion, completo = false, historial, className = '' }: Props) {
  const [tocada, setTocada] = useState(false);
  if (historial) return <TarjetaDelHistorial partido={partido} historial={historial} className={className} />;
  const abierta = completo || tocada;
  const elegido = eleccion?.elegido === partido.id;
  // Uno que espera a los ganadores de la ronda anterior todavía no se puede elegir.
  const sinJugadores = partido.jugadorA === null || partido.jugadorB === null;
  const borde = elegido
    ? 'border-2 border-noche rounded-[10px] ring-2 ring-lona-borde'
    : destacado === 'principal'
      ? 'border-2 border-noche rounded-[10px]'
      : destacado
        ? 'border border-borde-campo rounded-[10px]'
        : 'border border-linea rounded-lg';
  const elegible = eleccion !== undefined && !sinJugadores;

  return (
    <button
      type="button"
      data-partido={partido.id}
      aria-expanded={eleccion || completo ? undefined : abierta}
      aria-current={elegido ? 'true' : undefined}
      disabled={eleccion !== undefined && sinJugadores}
      onClick={() => (eleccion ? eleccion.alElegir(partido) : setTocada(!tocada))}
      className={`flex flex-col overflow-hidden bg-papel text-left disabled:cursor-default ${elegible ? 'hover:border-pizarra-500' : ''} ${borde} ${className}`}
    >
      {destacado &&
        (partido.plazoCumplido ? (
          <span className="flex h-[26px] items-center justify-center bg-linea-suave text-[11px] font-medium text-pizarra-500">
            {cuandoSeJuega(partido)}
          </span>
        ) : (
          <span
            className={`flex h-[26px] items-center justify-center text-[11px] ${
              destacado === 'principal' ? 'bg-lona-fondo font-semibold text-lona-texto' : 'bg-linea-suave font-medium text-pizarra-700'
            }`}
          >
            <ConCifras>{cuandoSeJuega(partido)}</ConCifras>
          </span>
        ))}
      <Fila partido={partido} lado="A" abierta={abierta} destacado={!!destacado} />
      <Fila partido={partido} lado="B" abierta={abierta} destacado={!!destacado} />
      {destacado && partido.sede && (
        <span className="flex h-7 items-center justify-center border-t border-linea-suave bg-niebla text-xs text-pizarra-500">
          {partido.sede}
        </span>
      )}
    </button>
  );
}

function TarjetaDelHistorial({ partido, historial, className }: { partido: PartidoDelCuadro; historial: Historial; className: string }) {
  const borde = historial.marcados.has(partido.id) ? 'border-2 border-noche rounded-[10px]' : 'border border-linea rounded-lg';
  const fecha = partido.fechaAcordada ? diaDelPartido(partido.fechaAcordada) : null;
  const elegido = (jugador: JugadorDelCuadro | null) => jugador !== null && jugador.jugadorId === historial.jugadorId;

  return (
    <div data-partido={partido.id} className={`flex overflow-hidden bg-papel ${borde} ${className}`}>
      <span className="flex min-w-0 flex-1 flex-col">
        <Fila partido={partido} lado="A" abierta destacado={false} grande resaltada={elegido(partido.jugadorA)} />
        <Fila partido={partido} lado="B" abierta destacado={false} grande resaltada={elegido(partido.jugadorB)} />
      </span>
      {historial.conDia && (
        <span className="flex w-[66px] shrink-0 flex-col items-center justify-center border-l border-linea-suave text-center text-[15px] leading-tight text-pizarra-500 xl:w-14 xl:text-[12.5px]">
          {fecha ? (
            <>
              <span>{fecha.semana}</span>
              <ConCifras>{fecha.dia}</ConCifras>
            </>
          ) : (
            // En dos renglones, como el día: en uno solo toca los bordes de la columna.
            <>
              <span>sin</span> <span>fecha</span>
            </>
          )}
        </span>
      )}
    </div>
  );
}

// Donde hubo un bye no hay partido (decisión 023): el lugar lleva a quien pasa directo, en una
// tarjeta del mismo alto que la de un partido, sin fondo y en gris (decisión 083). Con el mismo alto,
// los codos del cuadro siguen saliendo de la mitad de cada tarjeta. No se toca: no hay nada que abrir.
export function TarjetaPaseDirecto({
  jugador,
  rotulo,
  grande = false,
  className = '',
}: {
  jugador: JugadorDelCuadro;
  rotulo: string;
  // En el historial de un torneo terminado, del alto de sus partidos (decisión 222).
  grande?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex ${grande ? 'h-[94px] xl:h-16' : 'h-16'} flex-col justify-center gap-1 rounded-lg border border-linea px-2.5 ${className}`}>
      <NombreJugador jugador={jugador} className={`${grande ? 'text-[15px] xl:text-[13px]' : 'text-[13px]'} text-pizarra-500`} />
      <span className={`truncate ${grande ? 'text-[15px] xl:text-[12.5px]' : 'text-[12.5px]'} font-medium text-pizarra-450`}>{rotulo}</span>
    </div>
  );
}

type PropsFila = {
  partido: PartidoDelCuadro;
  lado: 'A' | 'B';
  abierta: boolean;
  destacado: boolean;
  grande?: boolean;
  // El jugador elegido en un torneo terminado: en negrita aunque haya perdido.
  resaltada?: boolean;
};

function Fila({ partido, lado, abierta, destacado, grande = false, resaltada = false }: PropsFila) {
  const jugador: JugadorDelCuadro | null = lado === 'A' ? partido.jugadorA : partido.jugadorB;
  const jugado = tieneResultado(partido);
  const gano = jugado && jugador !== null && partido.ganadorId === jugador.jugadorId;
  const perdio = jugado && !gano;
  const porSet = abierta ? gamesPorSet(partido, lado) : null;

  const fondo = gano ? 'bg-lona-fondo' : '';
  const separador = lado === 'B' ? 'border-t border-linea-suave' : '';
  const nombre = !jugador ? 'text-pizarra-450' : gano || destacado || resaltada ? 'font-semibold' : perdio ? 'text-pizarra-450' : '';
  const clase = `${destacado ? 'text-sm' : grande ? 'text-[15px] xl:text-[13px]' : 'text-[13px]'} ${nombre}`;
  const alto = destacado ? 'h-[34px]' : grande ? 'h-[46px] xl:h-[31px]' : 'h-[31px]';
  const tamanoDelMarcador = grande ? 'text-[15px] xl:text-xs' : 'text-xs';

  return (
    <span className={`flex ${alto} items-center justify-between gap-2 px-2.5 ${fondo} ${separador}`}>
      {jugador ? <NombreJugador jugador={jugador} className={clase} /> : <span className={clase}>a definir</span>}
      {porSet ? (
        // Cada set en su celda de ancho fijo: así el 8 de "6 3 8" queda arriba del 10 de "2 6 10".
        <span className={`flex shrink-0 gap-1.5 ${tamanoDelMarcador} ${gano ? 'font-semibold' : 'text-pizarra-450'}`}>
          {porSet.map((games, i) => (
            <Numero key={i} className="w-[2ch] text-right">
              {games}
            </Numero>
          ))}
        </span>
      ) : (
        <ConCifras className={`shrink-0 ${tamanoDelMarcador} ${gano ? 'font-semibold' : 'text-pizarra-450'}`}>{marcadorDelLado(partido, lado, abierta)}</ConCifras>
      )}
    </span>
  );
}
