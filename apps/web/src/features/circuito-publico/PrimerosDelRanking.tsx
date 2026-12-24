import type { PrimerosDeLaCategoria } from '@setpoint/shared';
import { Link } from 'react-router-dom';
import { NombreJugador } from '../../components/NombreJugador';
import { Numero } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import { estadoParaLaFicha } from '../ficha/vuelta';

// Los tres primeros de cada categoría. El nombre lleva a la ficha y la categoría, a su tabla entera.
export function PrimerosDelRanking({ slug, categorias }: { slug: string; categorias: PrimerosDeLaCategoria[] }) {
  return (
    <section aria-labelledby="ranking" className="flex min-w-0 flex-1 flex-col gap-3">
      <h2 id="ranking" className="text-xl font-semibold tracking-[-0.01em]">
        Ranking
      </h2>
      <Tarjeta className="flex flex-col">
        {categorias.map(({ categoriaId, categoria, filas }) => (
          <div key={categoriaId} className="flex flex-col gap-2 border-t border-linea-suave px-[18px] py-4 first:border-t-0 lg:px-6">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="text-[15px] font-medium text-pizarra-500">{categoria}</h3>
              <Link
                to={`/c/${slug}/ranking?categoria=${categoriaId}`}
                aria-label={`Ver toda la tabla de ${categoria}`}
                className="py-1 text-[15px] font-medium underline underline-offset-[3px] hover:text-pizarra-700"
              >
                Ver toda la tabla
              </Link>
            </div>
            <ol>
              {filas.map((fila) => (
                <li key={fila.jugadorId} className="grid grid-cols-[24px_minmax(0,1fr)_auto] items-baseline gap-2 py-1.5">
                  <Numero className="text-[15px] text-pizarra-500">{fila.puesto}</Numero>
                  <Link
                    to={`/c/${slug}/jugadores/${fila.jugadorId}`}
                    state={estadoParaLaFicha({ ruta: `/${slug}`, etiqueta: 'El circuito' })}
                    className="flex min-w-0 underline-offset-[3px] hover:underline"
                  >
                    <NombreJugador jugador={fila} className={`text-[17px] ${fila.puesto === 1 ? 'font-semibold' : ''}`} />
                  </Link>
                  <Numero className={`text-[17px] ${fila.puesto === 1 ? 'font-semibold' : ''}`}>{fila.puntos}</Numero>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </Tarjeta>
    </section>
  );
}
