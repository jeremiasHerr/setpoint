import {
  alConsuelo,
  nombreCompleto,
  puestoSiguiente,
  zonaConResultados,
  zonaTerminada,
  type MejoresDelPuestoSiguiente,
  type PartidoEnVivo,
  type TorneoEnVivo,
  type ZonaEnVivo,
} from '@setpoint/shared';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Chip } from '../../components/Chip';
import { ConCifras, Numero } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import { estadoParaLaFicha, type VueltaDeLaFicha } from '../ficha/vuelta';
import { alPrincipal, PLAZO_CUMPLIDO } from '../cuadros/cuadro';
import { faltaElResultado } from '../torneos/texto';
import { DesempateDeLaZona } from '../tablero/DesempateDeLaZona';
import { comoVieneLaZona, marcadorDesde, ZONA_SIN_RESULTADOS, type ContextoDeLaZona } from '../tablero/tablero';
import { laHora, elDia, tieneResultado } from './enVivo';
import { LineaDeNombres, Nombre, NombreJugador, NombresDelPartido } from '../../components/NombreJugador';

const rotulo = 'text-[12.5px] font-medium text-noche';

// La tabla de una zona: quién clasifica a cada cuadro se ve con el punto verde y la negrita,
// como en el tablero y en Mi zona. Cada nombre lleva a la ficha del jugador (decisión 074), que
// vuelve a las zonas (decisión 102). Debajo, los partidos de la zona con su resultado o su fecha.
function TablaDeZona({
  zona,
  slug,
  vuelta,
  usaRanking,
  contexto,
  className = '',
}: {
  zona: ZonaEnVivo;
  className?: string;
  slug: string;
  vuelta: VueltaDeLaFicha;
  usaRanking: boolean;
  contexto: Omit<ContextoDeLaZona, 'zonaTerminada'>;
}) {
  // En el celular las columnas de números se angostan para dejarle el lugar al nombre.
  const grilla = 'grid grid-cols-[minmax(0,1fr)_28px_40px_56px] items-center sm:grid-cols-[minmax(0,1fr)_36px_52px_64px]';
  // Sin ningún resultado, la tabla no dice quién clasifica (decisión 179).
  const conResultados = zonaConResultados(zona.partidos);
  return (
    <Tarjeta className={`overflow-hidden ${className}`}>
      <div className="flex items-center justify-between border-b border-linea px-4 py-3">
        <h3 className="text-[17px] font-semibold tracking-[-0.02em]">Zona {zona.grupo}</h3>
        <span className="text-xs text-pizarra-500">
          <Numero>{zona.partidos.filter(tieneResultado).length}</Numero> de <Numero>{zona.partidos.length}</Numero> jugados
        </span>
      </div>

      <div className={`${grilla} border-b border-linea bg-niebla`}>
        <span className="px-4 py-2 text-xs text-pizarra-500">jugador</span>
        <span className={`py-2 text-center ${rotulo}`}>pg</span>
        <span className={`py-2 text-center ${rotulo}`}>sets</span>
        <span className={`py-2 pr-4 text-right ${rotulo}`}>games</span>
      </div>
      {zona.filas.map((fila) => {
        const clasifica = conResultados && fila.destino === 'campeonato';
        return (
          <div key={fila.jugadorId} className={`${grilla} min-h-[46px] border-b border-linea-suave py-1`}>
            <div className="flex min-w-0 items-center gap-2.5 px-4">
              <Numero className={`text-xs ${clasifica ? 'text-pizarra-500' : 'text-pizarra-450'}`}>{fila.posicion}</Numero>
              <span className={`size-1.5 shrink-0 rounded-full ${clasifica ? 'bg-lona-texto' : 'bg-linea'}`} />
              <Link
                to={`/c/${slug}/jugadores/${fila.jugadorId}`}
                state={estadoParaLaFicha(vuelta)}
                className={`min-w-0 text-[15px] leading-tight hover:underline ${clasifica ? 'font-semibold' : 'font-medium text-pizarra-700'}`}
              >
                <NombreJugador jugador={fila} />
              </Link>
            </div>
            <Numero className={`text-center text-[15px] font-semibold ${clasifica ? '' : 'text-pizarra-700'}`}>{fila.partidosGanados}</Numero>
            <Numero className="text-center text-[13px] text-pizarra-500">
              {fila.setsGanados}-{fila.setsPerdidos}
            </Numero>
            <Numero className="pr-4 text-right text-[13px] text-pizarra-500">
              {fila.gamesGanados}-{fila.gamesPerdidos}
            </Numero>
          </div>
        );
      })}

      <div className="flex items-start gap-2.5 bg-niebla px-4 py-3">
        <span className={`mt-[7px] size-1.5 shrink-0 rounded-full ${conResultados ? 'bg-lona-texto' : 'bg-linea'}`} />
        <div className="flex flex-col gap-1">
          <p className="text-[13px] text-pizarra-500">
            {conResultados ? comoVieneLaZona(zona.filas, { ...contexto, zonaTerminada: zonaTerminada(zona.partidos) }) : ZONA_SIN_RESULTADOS}
          </p>
          <DesempateDeLaZona filas={zona.filas} usaRanking={usaRanking} />
        </div>
      </div>

      <ul className="flex flex-col px-4 py-2">
        {zona.partidos.map((partido) => (
          <PartidoDeZona key={partido.id} partido={partido} />
        ))}
      </ul>
    </Tarjeta>
  );
}

// Los terceros (o el puesto que siga) de todas las zonas, en el orden en que se comparan para completar el
// Campeonato (decisión 164): las mismas columnas que una zona, y los que entran, marcados como los
// clasificados. Es la tabla que ya publica POLENTA como "Mejores terceros". Viene ordenada de la API.
// Es una celda más de la grilla de las zonas, con su mismo ancho: ocupa el lugar que queda al lado de la
// última zona. Si la fila es más alta, la nota de abajo queda al pie, alineada con las zonas de al lado.
type PropsMejores = {
  mejores: MejoresDelPuestoSiguiente;
  slug: string;
  vuelta: VueltaDeLaFicha;
  aDonde: string;
  // Con los cuadros armados, las zonas ya terminaron y la comparación no cambia más.
  cerradas: boolean;
};

function TablaDeMejores({ mejores, slug, vuelta, aDonde, cerradas }: PropsMejores) {
  const grilla = 'grid grid-cols-[minmax(0,1fr)_28px_40px_56px] items-center sm:grid-cols-[minmax(0,1fr)_36px_52px_64px]';
  const puesto = puestoSiguiente(mejores.puesto - 1);
  return (
    <Tarjeta className="flex flex-col overflow-hidden">
      <div className="flex flex-col gap-0.5 border-b border-linea px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
        <h3 className="text-[17px] font-semibold tracking-[-0.02em]">Mejores {puesto.plural}</h3>
        <span className="text-xs text-pizarra-500">
          {mejores.entran === 1 ? 'el primero va' : <>los <Numero>{mejores.entran}</Numero> primeros van</>} {aDonde}
        </span>
      </div>

      <div className={`${grilla} border-b border-linea bg-niebla`}>
        <span className="px-4 py-2 text-xs text-pizarra-500">jugador</span>
        <span className={`py-2 text-center ${rotulo}`}>pg</span>
        <span className={`py-2 text-center ${rotulo}`}>sets</span>
        <span className={`py-2 pr-4 text-right ${rotulo}`}>games</span>
      </div>
      {mejores.filas.length === 0 && (
        <p className="border-b border-linea-suave px-4 py-3 text-[13px] text-pizarra-500">Se llena con los resultados de las zonas.</p>
      )}
      {mejores.filas.map((fila) => {
        const clasifica = fila.porMejorTercero;
        return (
          <div key={fila.jugadorId} className={`${grilla} min-h-[46px] border-b border-linea-suave py-1`}>
            <div className="flex min-w-0 items-center gap-2.5 px-4">
              <Numero className={`text-xs ${clasifica ? 'text-pizarra-500' : 'text-pizarra-450'}`}>{fila.posicion}</Numero>
              <span className={`size-1.5 shrink-0 rounded-full ${clasifica ? 'bg-lona-texto' : 'bg-linea'}`} />
              <div className="flex min-w-0 flex-col">
                <Link
                  to={`/c/${slug}/jugadores/${fila.jugadorId}`}
                  state={estadoParaLaFicha(vuelta)}
                  className={`min-w-0 text-[15px] leading-tight hover:underline ${clasifica ? 'font-semibold' : 'font-medium text-pizarra-700'}`}
                >
                  <NombreJugador jugador={fila} />
                </Link>
                <span className="text-xs text-pizarra-500">Zona {fila.grupo}</span>
              </div>
            </div>
            <Numero className={`text-center text-[15px] font-semibold ${clasifica ? '' : 'text-pizarra-700'}`}>{fila.partidosGanados}</Numero>
            <Numero className="text-center text-[13px] text-pizarra-500">
              {fila.setsGanados}-{fila.setsPerdidos}
            </Numero>
            <Numero className="pr-4 text-right text-[13px] text-pizarra-500">
              {fila.gamesGanados}-{fila.gamesPerdidos}
            </Numero>
          </div>
        );
      })}

      <div className="mt-auto flex flex-col gap-1 bg-niebla px-4 py-3">
        <p className="text-[13px] text-pizarra-500">
          {cerradas
            ? 'Se compararon entre zonas al terminar la fase de grupos.'
            : 'Se comparan entre zonas con los resultados de ahora: puede cambiar hasta que terminen todas.'}
        </p>
        {mejores.conDescarte && (
          <p className="text-[13px] text-pizarra-500">
            En las zonas de 4 no cuenta el partido contra el último, para comparar la misma cantidad de partidos.
          </p>
        )}
      </div>
    </Tarjeta>
  );
}

// "Pérez · Gómez   6-3 6-4", con el ganador en negrita. Sin resultado, la fecha (o que falta el
// resultado, si el día ya pasó), "a coordinar" o, con el plazo cumplido, el texto neutro (decisión 152).
function PartidoDeZona({ partido }: { partido: PartidoEnVivo }) {
  const { jugadorA, jugadorB } = partido;
  if (!jugadorA || !jugadorB) return null;
  const jugado = tieneResultado(partido);
  const dobleWo = partido.estado === 'doble_walkover';
  const ganador =
    jugado && !dobleWo && partido.ganadorId !== null
      ? partido.ganadorId === jugadorA.jugadorId
        ? jugadorA
        : jugadorB
      : null;
  const perdedor = ganador && (ganador === jugadorA ? jugadorB : jugadorA);

  return (
    // El texto del plazo cumplido es largo: en el celular va debajo, para que entren los dos nombres.
    <li
      className={`flex items-center justify-between gap-3 border-b border-linea-suave text-sm last:border-b-0 ${
        !jugado && !dobleWo && partido.plazoCumplido ? 'max-sm:flex-col max-sm:items-start max-sm:gap-0.5 max-sm:py-2 sm:h-[38px]' : 'h-[38px]'
      }`}
    >
      {dobleWo ? (
        <>
          <NombresDelPartido a={jugadorA} b={jugadorB} className="text-pizarra-500" />
          <span className="shrink-0 text-[13px] font-medium text-pizarra-500">W.O. doble</span>
        </>
      ) : ganador && perdedor ? (
        <>
          <LineaDeNombres title={`${nombreCompleto(ganador)} le ganó a ${nombreCompleto(perdedor)}`}>
            <span className="font-semibold">
              <Nombre jugador={ganador} />
            </span>
            <span className="text-pizarra-450"> le ganó a </span>
            <Nombre jugador={perdedor} />
          </LineaDeNombres>
          <ConCifras className="shrink-0 text-[13px] font-semibold">{marcadorDesde(partido, ganador.jugadorId)}</ConCifras>
        </>
      ) : (
        <>
          <NombresDelPartido a={jugadorA} b={jugadorB} className="text-pizarra-700" />
          {partido.plazoCumplido ? (
            <span className="shrink-0 text-[13px] text-pizarra-500">{PLAZO_CUMPLIDO}</span>
          ) : (
            <ConCifras className="shrink-0 text-[13px] text-pizarra-500">
              {partido.fechaAcordada
                ? (faltaElResultado(partido.fechaAcordada) ?? `${elDia(partido.fechaAcordada)} · ${laHora(partido.fechaAcordada)}`)
                : 'a coordinar'}
            </ConCifras>
          )}
        </>
      )}
    </li>
  );
}

// Cuántas columnas lleva la grilla para que las filas queden parejas y ninguna zona quede sola. Cuenta
// también la tabla de los mejores terceros, que es una celda más.
// La tabla de una zona necesita unos 300 px, así que cuatro columnas solo entran desde 2xl (1536 px);
// en xl (1280 px) cuatro zonas van de a dos. Con cantidad impar no hay dos columnas que cierren
// la fila, y la última queda sola en media fila; solo en el ancho mayor se completa con tres o cuatro columnas.
// Las clases van escritas enteras para que Tailwind las genere.
function columnasParaZonas(n: number): string {
  switch (n) {
    case 1:
      return 'max-w-[560px]';
    case 2:
      return 'md:grid-cols-2';
    case 3:
      return 'md:grid-cols-2 xl:grid-cols-3';
    case 4:
      return 'md:grid-cols-2 2xl:grid-cols-4';
    case 5:
      return 'md:grid-cols-2 xl:grid-cols-3';
    case 6:
      return 'md:grid-cols-2 xl:grid-cols-3';
    case 7:
      return 'md:grid-cols-2 2xl:grid-cols-4';
    case 8:
      return 'md:grid-cols-2 2xl:grid-cols-4';
    default:
      return 'md:grid-cols-2 xl:grid-cols-3';
  }
}

// En el celular entran hasta 7 letras de 44 px en una fila; con más, en filas iguales.
const letrasPorFila = (zonas: number) => (zonas > 7 ? Math.ceil(zonas / Math.ceil(zonas / 7)) : zonas);

type PropsZonas = {
  torneo: TorneoEnVivo;
  slug: string;
  // Con el torneo terminado (decisión 222): debajo de 1280 se ve una zona a la vez, y la del jugador
  // elegido lleva borde noche.
  deAUna?: boolean;
  zonaDelElegido?: string;
};

// Todas las zonas, una debajo de la otra en el celular y en columnas en escritorio.
export function ZonasEnVivo({ torneo, slug, deAUna = false, zonaDelElegido }: PropsZonas) {
  // La letra tocada vale mientras no cambie el jugador elegido: al elegir otro, se va a su zona.
  const [tocada, setTocada] = useState<{ letra: string; para?: string }>();
  const letra = (tocada && tocada.para === zonaDelElegido ? tocada.letra : zonaDelElegido) ?? torneo.zonas[0]?.grupo;
  const claseDeZona = (grupo: string) =>
    `${deAUna && grupo !== letra ? 'max-xl:hidden' : ''} ${grupo === zonaDelElegido ? 'border-noche!' : ''}`;

  // Los mejores del puesto siguiente que completan el Campeonato (decisión 164).
  const entran = torneo.mejoresDelPuestoSiguiente?.entran ?? 0;
  const puesto = puestoSiguiente(torneo.clasificanPorGrupo);
  const mejores = entran === 0 ? '' : entran === 1 ? ` y el mejor ${puesto.singular}` : ` y los ${entran} mejores ${puesto.plural}`;
  const consuelo = torneo.tieneComplementaria ? `${entran > 0 ? ',' : ''} y el resto ${alConsuelo(torneo.nombreCuadroConsuelo)}` : '';
  const vuelta = { ruta: `/c/${slug}/torneos/${torneo.torneoId}/en-vivo?ver=zonas`, etiqueta: `${torneo.nombre} en vivo`, torneoId: torneo.torneoId };
  const primeros = torneo.clasificanPorGrupo === 1 ? 'El primero de cada zona' : `Los ${torneo.clasificanPorGrupo} primeros de cada zona`;
  const verbo = torneo.clasificanPorGrupo === 1 && entran === 0 ? 'va' : 'van';
  // Sin cuadro consuelo, la ronda del cuadro: "van a semis" (decisión 217).
  const aDonde = alPrincipal(torneo.zonas, torneo.clasificanPorGrupo, torneo.tieneComplementaria);
  const contexto = {
    alPrincipal: aDonde,
    nombreConsuelo: torneo.nombreCuadroConsuelo,
    mejores: { entran, clasificanPorGrupo: torneo.clasificanPorGrupo },
    todasTerminadas: torneo.zonas.every((zona) => zonaTerminada(zona.partidos)),
  };
  return (
    <section className="flex flex-col gap-4">
      <p className="text-[15px] text-pizarra-500">
        {primeros}{mejores} {verbo} {aDonde}
        {consuelo}.{torneo.hayCuadros && ' Las zonas ya terminaron: así quedaron.'}
      </p>
      {deAUna && torneo.zonas.length > 1 && (
        <div
          role="group"
          aria-label="Qué zona ver"
          className="grid gap-1.5 xl:hidden"
          style={{ gridTemplateColumns: `repeat(${letrasPorFila(torneo.zonas.length)}, minmax(0, 1fr))` }}
        >
          {torneo.zonas.map((zona) => (
            <Chip
              key={zona.grupo}
              activo={zona.grupo === letra}
              aria-label={`Zona ${zona.grupo}`}
              onClick={() => setTocada({ letra: zona.grupo, para: zonaDelElegido })}
              className="h-11! justify-center text-[15px]!"
            >
              {zona.grupo}
            </Chip>
          ))}
        </div>
      )}
      <div className={`grid gap-4 ${columnasParaZonas(torneo.zonas.length + (torneo.mejoresDelPuestoSiguiente ? 1 : 0))}`}>
        {torneo.zonas.map((zona) => (
          <TablaDeZona
            key={zona.grupo}
            zona={zona}
            slug={slug}
            vuelta={vuelta}
            usaRanking={torneo.usaRanking}
            contexto={contexto}
            className={claseDeZona(zona.grupo)}
          />
        ))}
        {torneo.mejoresDelPuestoSiguiente && (
          <TablaDeMejores
            mejores={torneo.mejoresDelPuestoSiguiente}
            slug={slug}
            vuelta={vuelta}
            aDonde={aDonde}
            cerradas={torneo.hayCuadros}
          />
        )}
      </div>
    </section>
  );
}
