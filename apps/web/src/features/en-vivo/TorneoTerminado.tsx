import { buscarPorNombre, estaBuscando, nombreCompleto, recorridoDelJugador, type Cuadros, type TorneoEnVivo } from '@setpoint/shared';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Esqueleto } from '../../components/Esqueleto';
import { ErrorApi } from '../../lib/api';
import { finalDe, nombreDelCuadro } from '../cuadros/cuadro';
import { CuadroCompleto } from '../cuadros/CuadroCompleto';
import { CuadroPorRonda } from '../cuadros/CuadroPorRonda';
import type { Historial } from '../cuadros/TarjetaPartido';
import { useCuadrosPublicos } from '../cuadros/useCuadrosPublicos';
import { MarcadorDeLaFinal } from './MarcadorDeLaFinal';
import { RankingDelTorneo, type JugadorBuscable } from './RankingDelTorneo';
import { ZonasEnVivo } from './ZonasEnVivo';

type Props = { torneo: TorneoEnVivo; slug: string; id: string };

// La página en vivo con las finales jugadas (decisión 222): quién ganó, cómo quedó el ranking y todos
// los partidos, en los cuadros y en las zonas.
export function TorneoTerminado({ torneo, slug, id }: Props) {
  const cuadros = useCuadrosPublicos(slug, id, torneo.terminado!.cerrado);

  if (cuadros.isPending) return <Esqueleto forma="bloque" />;
  if (!cuadros.data) {
    return (
      <p className="text-[15px] text-pizarra-700">
        {cuadros.error instanceof ErrorApi && cuadros.error.codigo === 'SIN_CONEXION'
          ? 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.'
          : 'No pudimos cargar los cuadros. Probá de nuevo en unos minutos.'}
      </p>
    );
  }
  return <Contenido torneo={torneo} slug={slug} cuadros={cuadros.data} />;
}

// Se puede buscar a los del ranking y a quien jugó el torneo y ya no está en la categoría.
function buscables(torneo: TorneoEnVivo): JugadorBuscable[] {
  const delRanking = torneo.terminado!.ranking?.filas ?? [];
  const enElRanking = new Set(delRanking.map((f) => f.jugadorId));
  const delTorneo = torneo.zonas
    .flatMap((z) => z.filas)
    .filter((f) => !enElRanking.has(f.jugadorId))
    .map(({ jugadorId, nombre, apellido }) => ({ jugadorId, nombre, apellido }))
    .sort((a, b) => a.apellido.localeCompare(b.apellido, 'es'));
  return [...delRanking, ...delTorneo];
}

function Contenido({ torneo, slug, cuadros }: { torneo: TorneoEnVivo; slug: string; cuadros: Cuadros }) {
  const [busqueda, setBusqueda] = useState('');
  const [tocado, setTocado] = useState<number | null>(null);
  const todos = buscables(torneo);
  const resultados = estaBuscando(busqueda) ? buscarPorNombre(todos, busqueda) : null;
  // El que se tocó en la tabla o, si la búsqueda encuentra a uno solo, ese.
  const elegido = todos.find((j) => j.jugadorId === tocado) ?? (resultados?.length === 1 ? resultados[0] : null);
  const recorrido = elegido && recorridoDelJugador(elegido.jugadorId, torneo.zonas, cuadros.cuadros);

  const principal = cuadros.cuadros.find((c) => c.cuadro === 'campeonato');
  const final = principal && finalDe(principal);
  const historial: Historial = {
    conDia: torneo.calendario.length > 0,
    jugadorId: elegido?.jugadorId,
    marcados: new Set(elegido ? recorrido?.partidos.map((p) => p.id) : final ? [final.id] : []),
  };

  return (
    <>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <MarcadorDeLaFinal cuadros={cuadros.cuadros} nombreCuadroConsuelo={torneo.nombreCuadroConsuelo} />
        <RankingDelTorneo
          torneo={torneo}
          slug={slug}
          busqueda={busqueda}
          resultados={resultados}
          elegido={elegido}
          jugadores={todos}
          recorrido={recorrido}
          alBuscar={(texto) => {
            setBusqueda(texto);
            setTocado(null);
          }}
          alElegir={(jugador) => {
            setBusqueda(nombreCompleto(jugador));
            setTocado(jugador.jugadorId);
          }}
        />
      </div>

      <CuadrosYZonas
        torneo={torneo}
        slug={slug}
        cuadros={cuadros}
        historial={historial}
        zonaDelElegido={torneo.zonas.find((z) => z.filas.some((f) => f.jugadorId === elegido?.jugadorId))?.grupo}
      />
    </>
  );
}

type Ver = 'cuadros' | 'complementaria' | 'zonas';

type PropsDeAbajo = { torneo: TorneoEnVivo; slug: string; cuadros: Cuadros; historial: Historial; zonaDelElegido?: string };

// Desde 1280 los cuadros van juntos, en una pestaña; debajo, cada uno en la suya.
function CuadrosYZonas({ torneo, slug, cuadros, historial, zonaDelElegido }: PropsDeAbajo) {
  const [parametros, setParametros] = useSearchParams();
  const consuelo = cuadros.cuadros.find((c) => c.cuadro === 'complementaria');
  const pedida = parametros.get('ver');
  // Cualquier otra, incluida la del calendario que ya no está, abre los cuadros.
  const ver: Ver = pedida === 'zonas' ? 'zonas' : pedida === 'complementaria' && consuelo ? 'complementaria' : 'cuadros';
  const uno = cuadros.cuadros.length < 2;
  const zonas = { clave: 'zonas' as const, nombre: 'Zonas', activa: ver === 'zonas' };

  const juntas = [{ clave: 'cuadros' as const, nombre: uno ? 'Cuadro' : 'Cuadros', activa: ver !== 'zonas' }, zonas];
  const separadas = [
    ...cuadros.cuadros.map((c) => {
      const clave: Ver = c.cuadro === 'complementaria' ? 'complementaria' : 'cuadros';
      return { clave, nombre: uno ? 'Cuadro' : nombreDelCuadro(c.cuadro, cuadros.nombreCuadroConsuelo), activa: ver === clave };
    }),
    zonas,
  ];
  const elegir = (clave: Ver) => setParametros({ ver: clave }, { replace: true });
  const enElCelular = ver === 'complementaria' ? consuelo : cuadros.cuadros[0];

  return (
    <section className="flex flex-col gap-4 pt-2">
      <Pestanas pestanas={juntas} alElegir={elegir} className="hidden xl:flex" />
      <Pestanas pestanas={separadas} alElegir={elegir} className="flex border-b border-linea xl:hidden" />

      {ver === 'zonas' ? (
        <ZonasEnVivo torneo={torneo} slug={slug} deAUna zonaDelElegido={zonaDelElegido} />
      ) : (
        <>
          <div className="xl:hidden">
            {enElCelular && (
              <CuadroPorRonda key={enElCelular.cuadro} cuadro={enElCelular} consuelo={cuadros.nombreCuadroConsuelo} historial={historial} />
            )}
          </div>
          <div className="hidden flex-col gap-10 xl:flex">
            {cuadros.cuadros.map((c) => (
              <div key={c.cuadro} className="overflow-x-auto pb-1">
                <CuadroCompleto cuadro={c} consuelo={cuadros.nombreCuadroConsuelo} historial={historial} repartido sinTitulo={uno} />
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

// Subrayadas, como las pestañas del torneo de design.md: los chips son para filtrar adentro.
function Pestanas({
  pestanas,
  alElegir,
  className,
}: {
  pestanas: { clave: Ver; nombre: string; activa: boolean }[];
  alElegir: (clave: Ver) => void;
  className: string;
}) {
  return (
    <div role="group" aria-label="Qué ver" className={`flex-wrap gap-x-6 ${className}`}>
      {pestanas.map(({ clave, nombre, activa }) => (
        <button
          key={clave}
          type="button"
          aria-pressed={activa}
          onClick={() => alElegir(clave)}
          className={`h-11 border-b-2 text-[15px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche ${
            activa ? 'border-noche font-semibold text-noche' : 'border-transparent font-medium text-pizarra-700 hover:text-noche'
          }`}
        >
          {nombre}
        </button>
      ))}
    </div>
  );
}
