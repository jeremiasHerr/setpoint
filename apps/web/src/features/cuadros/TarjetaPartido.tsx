import type { JugadorDelCuadro, PartidoDelCuadro } from '@setpoint/shared';
import { useState } from 'react';
import { ConCifras, Numero } from '../../components/Numero';
import { cuandoSeJuega, gamesPorSet, marcadorDelLado, tieneResultado, type Destacado } from './cuadro';

// Para elegir un partido desde el cuadro (Cargar resultado): tocarlo lo elige en vez de abrirlo.
export type Eleccion = {
  elegido?: number;
  alElegir: (partido: PartidoDelCuadro) => void;
};

type Props = {
  partido: PartidoDelCuadro;
  destacado?: Destacado;
  eleccion?: Eleccion;
  // Con lugar de sobra: el nombre completo y el marcador set por set, sin tener que tocarla (decisión 161).
  completo?: boolean;
  className?: string;
};

// Un partido del cuadro: dos filas con el resultado en sets (design.md §6). Al tocarlo, cada fila
// muestra los games de cada set.
export function TarjetaPartido({ partido, destacado, eleccion, completo = false, className = '' }: Props) {
  const [tocada, setTocada] = useState(false);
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
      <Fila partido={partido} lado="A" abierta={abierta} destacado={!!destacado} completo={completo} />
      <Fila partido={partido} lado="B" abierta={abierta} destacado={!!destacado} completo={completo} />
      {destacado && partido.sede && (
        <span className="flex h-7 items-center justify-center border-t border-linea-suave bg-niebla text-xs text-pizarra-500">
          {partido.sede}
        </span>
      )}
    </button>
  );
}

// Donde hubo un bye no hay partido (decisión 023): el lugar lleva a quien pasa directo, en una
// tarjeta del mismo alto que la de un partido, sin fondo y en gris (decisión 083). Con el mismo alto,
// los codos del cuadro siguen saliendo de la mitad de cada tarjeta. No se toca: no hay nada que abrir.
export function TarjetaPaseDirecto({ jugador, rotulo, className = '' }: { jugador: JugadorDelCuadro; rotulo: string; className?: string }) {
  return (
    <div className={`flex h-16 flex-col justify-center gap-1 rounded-lg border border-linea px-2.5 ${className}`}>
      <span className="truncate text-[13px] text-pizarra-500" title={`${jugador.nombre} ${jugador.apellido}`}>
        {jugador.apellido}
      </span>
      <span className="truncate text-[12.5px] font-medium text-pizarra-450">{rotulo}</span>
    </div>
  );
}

type PropsFila = { partido: PartidoDelCuadro; lado: 'A' | 'B'; abierta: boolean; destacado: boolean; completo: boolean };

function Fila({ partido, lado, abierta, destacado, completo }: PropsFila) {
  const jugador: JugadorDelCuadro | null = lado === 'A' ? partido.jugadorA : partido.jugadorB;
  const jugado = tieneResultado(partido);
  const gano = jugado && jugador !== null && partido.ganadorId === jugador.jugadorId;
  const perdio = jugado && !gano;
  const porSet = abierta ? gamesPorSet(partido, lado) : null;

  const fondo = gano ? 'bg-lona-fondo' : '';
  const separador = lado === 'B' ? 'border-t border-linea-suave' : '';
  const nombre = !jugador ? 'text-pizarra-450' : gano || destacado ? 'font-semibold' : perdio ? 'text-pizarra-450' : '';

  return (
    <span className={`flex ${destacado ? 'h-[34px]' : 'h-[31px]'} items-center justify-between gap-2 px-2.5 ${fondo} ${separador}`}>
      <span
        className={`truncate ${destacado ? 'text-sm' : 'text-[13px]'} ${nombre}`}
        title={jugador ? `${jugador.nombre} ${jugador.apellido}` : undefined}
      >
        {jugador ? (completo ? `${jugador.nombre} ${jugador.apellido}` : jugador.apellido) : 'a definir'}
      </span>
      {porSet ? (
        // Cada set en su celda de ancho fijo: así el 8 de "6 3 8" queda arriba del 10 de "2 6 10".
        <span className={`flex shrink-0 gap-1.5 text-xs ${gano ? 'font-semibold' : 'text-pizarra-450'}`}>
          {porSet.map((games, i) => (
            <Numero key={i} className="w-[2ch] text-right">
              {games}
            </Numero>
          ))}
        </span>
      ) : (
        <ConCifras className={`shrink-0 text-xs ${gano ? 'font-semibold' : 'text-pizarra-450'}`}>{marcadorDelLado(partido, lado, abierta)}</ConCifras>
      )}
    </span>
  );
}
