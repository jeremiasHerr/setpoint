import { useState } from 'react';
import { ConCifras, Numero } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import type { JugadorDelFinal, TotalComparado, ZonaDelFinal } from './final-del-torneo';
import { NombreJugador } from '../../components/NombreJugador';

type Props = {
  zonas: ZonaDelFinal[];
  // Con los sets y games ganados: una importación de antes de la decisión 209 no los tiene.
  conTabla: boolean;
};

const conSigno = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const cambiaDePuesto = (j: JugadorDelFinal) => j.enElPdf !== null && j.enElPdf !== j.puesto;

// Un total de la tabla. Si el PDF dice otro, debajo, chico.
function Total({ jugador, total, conSignoMas, className = 'px-2' }: { jugador: JugadorDelFinal; total: TotalComparado; conSignoMas?: boolean; className?: string }) {
  const valor = jugador[total];
  const pdf = jugador.distintos[total];
  const escrito = (n: number) => (conSignoMas ? conSigno(n) : String(n));
  return (
    <td className={`text-right ${className}`}>
      <Numero className={total === 'partidosGanados' ? 'font-semibold' : ''}>{escrito(valor)}</Numero>
      {pdf !== undefined && (
        <span className="block text-xs text-pizarra-500">
          PDF <Numero>{escrito(pdf)}</Numero>
        </span>
      )}
    </td>
  );
}

// Cada zona del torneo importado como quedó, con el puesto que tenía en el PDF al margen, como la fila
// de la planilla en el final del ranking (decisión 209). Abre en la primera zona distinta, y dice por qué.
export function CompararConElPdf({ zonas, conTabla }: Props) {
  // Abre en la primera zona con un puesto distinto, que es lo que un jugador nota en el link; si no hay,
  // en la primera con un total distinto.
  const [elegida, setElegida] = useState(() => {
    const conPuesto = zonas.findIndex((z) => z.jugadores.some(cambiaDePuesto));
    return conPuesto >= 0 ? conPuesto : Math.max(0, zonas.findIndex((z) => z.distinta));
  });
  const zona = zonas[Math.min(elegida, zonas.length - 1)];
  if (!zona) return null;
  const distintas = zonas.filter((z) => z.distinta);
  const algunPuesto = zona.jugadores.some(cambiaDePuesto);

  return (
    <Tarjeta className="flex min-w-0 flex-col overflow-hidden">
      <div className="flex flex-col gap-1 p-4 md:px-5 md:pt-[18px] md:pb-3.5">
        <h2 className="text-[17px] font-semibold">Compará con tu PDF</h2>
        <p className="max-w-[70ch] text-sm leading-normal text-pizarra-500">
          Cada zona como quedó, en el orden del reglamento. A la izquierda, el puesto que tenía en tu PDF.
        </p>
      </div>

      <div role="group" aria-label="Zona" className="flex flex-wrap gap-1.5 px-4 pb-3.5 md:gap-2 md:px-5">
        {zonas.map((z, i) => (
          <button
            key={z.nombre}
            type="button"
            aria-pressed={z === zona}
            onClick={() => setElegida(i)}
            className={`inline-flex h-11 items-center gap-1.5 rounded-control border px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche md:h-9 ${
              z === zona ? 'border-noche bg-noche text-white' : `${z.distinta ? 'border-noche' : 'border-linea'} bg-papel text-noche hover:bg-linea-suave`
            }`}
          >
            {z.nombre}
            {z.distinta ? (
              <span className={`text-[13px] font-normal ${z === zona ? 'text-pizarra-400' : 'text-pizarra-500'}`}>· distinta</span>
            ) : (
              <>
                <span className={`hidden text-[13px] font-normal md:inline ${z === zona ? 'text-pizarra-400' : 'text-pizarra-500'}`}>· igual</span>
                <span className="sr-only md:hidden">, igual</span>
              </>
            )}
          </button>
        ))}
      </div>

      <table className="w-full border-collapse text-left">
        <caption className="sr-only">Zona {zona.nombre}</caption>
        <thead>
          <tr className="h-[38px] border-y border-linea bg-niebla text-[12.5px] whitespace-nowrap">
            <th scope="col" className="w-12 border-r border-linea bg-linea-suave text-center font-medium md:w-16">
              Tu PDF
            </th>
            <th scope="col" className="w-8 pr-1.5 text-right font-medium md:w-10 md:pr-2">
              Pos
            </th>
            <th scope="col" className="pl-2 font-medium">
              Jugador
            </th>
            <th scope="col" className="w-11 px-2 text-right font-medium">
              PG
            </th>
            {conTabla && (
              <th scope="col" className="hidden w-12 px-2 text-right font-medium md:table-cell">
                Sets
              </th>
            )}
            <th scope="col" className="w-14 pl-2 pr-4 text-right font-medium md:w-[60px] md:pr-2">
              Dif set
            </th>
            {conTabla && (
              <th scope="col" className="hidden w-14 px-2 text-right font-medium md:table-cell">
                Games
              </th>
            )}
            <th scope="col" className="hidden w-[76px] pl-2 pr-5 text-right font-medium md:table-cell">
              Dif game
            </th>
          </tr>
        </thead>
        <tbody>
          {zona.jugadores.map((j) => {
            const cambia = cambiaDePuesto(j);
            return (
              <tr key={j.clave} className="h-[50px] border-b border-linea-suave">
                <td className={`border-r border-linea text-center ${cambia ? 'bg-noche text-white' : 'bg-linea-suave text-pizarra-500'}`}>
                  <Numero className="text-[13px]">{j.enElPdf === null ? '–' : `${j.enElPdf}.º`}</Numero>
                </td>
                <td className="pr-1.5 text-right md:pr-2">
                  <Numero className="text-pizarra-500">{j.puesto}</Numero>
                </td>
                <td className="max-w-0 pl-2">
                  <NombreJugador jugador={j} className="text-[15px] font-medium md:text-base" />
                  {cambia && <ConCifras className="block text-[13px] text-pizarra-500">{`en tu PDF, ${j.enElPdf}.º`}</ConCifras>}
                </td>
                <Total jugador={j} total="partidosGanados" />
                {conTabla && (
                  <td className="hidden px-2 text-right md:table-cell">
                    <Numero>{j.setsGanados}</Numero>
                  </td>
                )}
                <Total jugador={j} total="difSets" conSignoMas className="pl-2 pr-4 md:pr-2" />
                {conTabla && (
                  <td className="hidden px-2 text-right md:table-cell">
                    <Numero>{j.gamesGanados}</Numero>
                  </td>
                )}
                <Total jugador={j} total="difGames" conSignoMas className="hidden pl-2 pr-5 md:table-cell" />
              </tr>
            );
          })}
        </tbody>
      </table>

      {zona.porQue.length > 0 && (
        <div className="flex flex-col gap-2 px-4 py-3.5 text-sm leading-normal text-pizarra-500 md:px-5">
          {zona.porQue.map((p) => (
            <p key={p.pdf} className="max-w-[72ch]">
              <ConCifras className="font-semibold text-noche">{p.pdf}</ConCifras> <ConCifras>{p.razon}</ConCifras>
            </p>
          ))}
          <p className="max-w-[72ch]">
            {algunPuesto
              ? 'Para el sistema vale el reglamento: es el orden que se ve en el link del torneo.'
              : 'Valen los resultados de la grilla, que son los que se cargaron.'}
          </p>
        </div>
      )}

      <p className="mt-auto bg-niebla px-4 py-[13px] text-[13px] text-pizarra-500 md:px-5">
        {distintas.length === 0 ? (
          <>
            {zonas.length === 1 ? 'La zona quedó' : <>Las <Numero>{zonas.length}</Numero> zonas quedaron</>} igual que tu PDF.
          </>
        ) : distintas.length === 1 && zona.distinta ? (
          zonas.length === 1 ? (
            'Es la única zona del torneo.'
          ) : (
            <>
              {zonas.length === 2 ? 'La otra zona quedó' : <>Las otras <Numero>{zonas.length - 1}</Numero> zonas quedaron</>} igual que tu PDF.
            </>
          )
        ) : distintas.length === 1 ? (
          `La ${distintas[0].nombre} es la única distinta de tu PDF.`
        ) : (
          <>
            <Numero>{zonas.length - distintas.length}</Numero> de <Numero>{zonas.length}</Numero> zonas quedaron igual que tu PDF.
          </>
        )}
      </p>
    </Tarjeta>
  );
}
