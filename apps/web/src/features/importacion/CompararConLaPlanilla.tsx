import type { TorneoDelCalendario } from '@setpoint/shared';
import { useState } from 'react';
import { Numero } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import { abreviarTorneo } from '../ranking/casilleros';
import { anioCorto, type CategoriaImportada, type JugadorImportado } from './final';

type Props = {
  categorias: CategoriaImportada[];
  torneosDelCalendario: TorneoDelCalendario[];
};

// Los que se ven antes de pedir el resto: lo de arriba del ranking, que es lo que se mira primero.
const PRIMEROS = 8;

// El punto del jugador, sobre papel: lima con borde noche, porque el lima solo sobre blanco no se ve,
// o pizarra. Es el color de su marca en el resumen.
function Punto({ nuevo }: { nuevo: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`size-2.5 shrink-0 rounded-full ${nuevo ? 'border border-noche bg-lona' : 'bg-pizarra-450'}`}
    />
  );
}

// "pri 25": el torneo y su año, si todos los casilleros de la columna son del mismo año.
function Encabezado({ torneo, jugadores }: { torneo: TorneoDelCalendario; jugadores: JugadorImportado[] }) {
  const anios = [...new Set(jugadores.flatMap((j) => j.casilleros.filter((c) => c.etapaId === torneo.id).map((c) => c.anio)))].sort();
  return (
    <th
      scope="col"
      title={anios.length > 0 ? `${torneo.nombre} ${anios.join(' · ')}` : torneo.nombre}
      className="hidden w-[62px] px-1 text-right font-medium md:table-cell"
    >
      {abreviarTorneo(torneo.nombre)}
      {anios.length === 1 && <Numero className="ml-[3px] text-xs">{anioCorto(anios[0])}</Numero>}
    </th>
  );
}

// El ranking como quedó, con la fila de la planilla de la que salió cada jugador a la izquierda, con la
// forma del margen numerado del Excel (decisión 208): se lee con el archivo abierto al lado.
export function CompararConLaPlanilla({ categorias, torneosDelCalendario }: Props) {
  const [elegida, setElegida] = useState(0);
  const [todos, setTodos] = useState(false);
  const categoria = categorias[Math.min(elegida, categorias.length - 1)];
  if (!categoria) return null;
  const { jugadores, rotulo } = categoria;
  const visibles = todos ? jugadores : jugadores.slice(0, PRIMEROS);

  return (
    <Tarjeta className="flex min-w-0 flex-col overflow-hidden">
      <div className="flex flex-col gap-2.5 p-4 md:flex-row md:items-end md:justify-between md:gap-4 md:px-5 md:pt-[18px] md:pb-3.5">
        <div className="flex flex-col gap-1">
          <h2 className="text-[17px] font-semibold">Compará con tu planilla</h2>
          <p className="max-w-[58ch] text-sm leading-normal text-pizarra-500">
            Así quedó el ranking de {categoria.nombre}. A la izquierda, {rotulo === 'fila' ? 'la fila' : 'el renglón'} de tu
            planilla de {rotulo === 'fila' ? 'la' : 'el'} que salió cada jugador.
          </p>
        </div>
        <p className="flex shrink-0 items-center gap-3.5 text-[13px] text-pizarra-500">
          <span className="flex items-center gap-[7px]">
            <Punto nuevo />
            nuevo
          </span>
          <span className="flex items-center gap-[7px]">
            <Punto nuevo={false} />
            ya estaba
          </span>
        </p>
      </div>

      {categorias.length > 1 && (
        <div role="group" aria-label="Categoría" className="flex flex-wrap gap-2 px-4 pb-3.5 md:px-5">
          {categorias.map((c, i) => (
            <button
              key={c.nombre}
              type="button"
              aria-pressed={c === categoria}
              onClick={() => {
                setElegida(i);
                setTodos(false);
              }}
              className={`h-9 rounded-control border px-3.5 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche ${
                c === categoria ? 'border-noche bg-noche text-white' : 'border-linea bg-papel text-noche hover:bg-linea-suave'
              }`}
            >
              {c.nombre}
            </button>
          ))}
        </div>
      )}

      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="h-[38px] border-y border-linea bg-niebla text-[12.5px]">
            <th scope="col" className="w-[52px] border-r border-linea bg-linea-suave text-center font-medium md:w-[58px]">
              {rotulo === 'fila' ? 'Fila' : 'Renglón'}
            </th>
            <th scope="col" className="hidden w-[42px] pr-2 text-right font-medium md:table-cell">
              Pos
            </th>
            <th scope="col" className="pl-2.5 font-medium md:pl-2">
              Jugador
            </th>
            {torneosDelCalendario.map((t) => (
              <Encabezado key={t.id} torneo={t} jugadores={jugadores} />
            ))}
            <th scope="col" className="w-[60px] pr-4 text-right font-medium md:w-[90px] md:pr-5">
              Puntos
            </th>
          </tr>
        </thead>
        <tbody>
          {visibles.map((j) => (
            <tr key={j.jugadorId} className="h-[50px] border-b border-linea-suave">
              <td className="border-r border-linea bg-linea-suave text-center">
                <Numero className="text-[13px] text-pizarra-500">{j.enLaPlanilla}</Numero>
              </td>
              <td className="hidden pr-2 text-right md:table-cell">
                <Numero className="text-pizarra-500">{j.puesto}</Numero>
              </td>
              <td className="pl-2.5 md:pl-2">
                <span className="flex min-w-0 items-center gap-2.5 font-medium">
                  <Punto nuevo={j.nuevo} />
                  <span className="truncate">{j.nombre}</span>
                  <span className="sr-only">{j.nuevo ? ', nuevo' : ', ya estaba'}</span>
                </span>
              </td>
              {torneosDelCalendario.map((t) => {
                const puntos = j.casilleros.find((c) => c.etapaId === t.id)?.puntos ?? 0;
                return (
                  <td key={t.id} className="hidden px-1 text-right md:table-cell">
                    <Numero className={puntos === 0 ? 'text-pizarra-450' : ''}>{puntos}</Numero>
                  </td>
                );
              })}
              <td className="pr-4 text-right md:pr-5">
                <Numero className="text-base font-semibold">{j.puntos}</Numero>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="flex flex-col gap-1.5 bg-niebla px-4 py-[13px] text-[13px] text-pizarra-500 md:flex-row md:items-center md:justify-between md:gap-4 md:px-5">
        <span>
          {jugadores.length <= PRIMEROS ? (
            jugadores.length === 1 ? 'El único, con sus puntos' : <>Los <Numero>{jugadores.length}</Numero>, de más a menos puntos</>
          ) : todos ? (
            <>Los <Numero>{jugadores.length}</Numero>, de más a menos puntos</>
          ) : (
            <>
              Mostrando <Numero>{PRIMEROS}</Numero> de <Numero>{jugadores.length}</Numero>, de más a menos puntos
            </>
          )}
        </span>
        {jugadores.length > PRIMEROS && (
          <button
            type="button"
            onClick={() => setTodos((t) => !t)}
            className="self-start text-sm font-medium text-noche underline underline-offset-[3px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche md:self-auto"
          >
            Ver los {todos ? 'primeros ' : ''}<Numero>{todos ? PRIMEROS : jugadores.length}</Numero>
          </button>
        )}
      </div>
    </Tarjeta>
  );
}
