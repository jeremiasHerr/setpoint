import { nombreEnFrase, type CampeonDelTorneo } from '@setpoint/shared';
import { Link } from 'react-router-dom';
import { ConCifras } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';

const mesYAnio = new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' });
const cuando = (dia: string) => mesYAnio.format(new Date(`${dia}T12:00:00`));

// El tablero de campeones, como el que cuelga en la pared del club: un renglón por torneo, del último al
// primero, con el nombre del que ganó como lo más grande. Cada renglón lleva a su torneo.
export function Campeones({ slug, campeones, nombreCuadroConsuelo }: { slug: string; campeones: CampeonDelTorneo[]; nombreCuadroConsuelo: string }) {
  return (
    <section aria-labelledby="campeones">
      <Tarjeta variante="noche" className="flex flex-col overflow-hidden p-0! pt-[18px]! lg:pt-7!">
        <h2 id="campeones" className="px-[18px] pb-3 text-xl font-semibold tracking-[-0.01em] text-white lg:px-8">
          Campeones
        </h2>
        <ul>
          {campeones.map(({ torneoId, nombre, termino, campeon, campeonDelConsuelo }, i) => (
            <li key={torneoId} className="border-t border-borde-noche">
              <Link
                to={`/c/${slug}/torneos/${torneoId}/en-vivo`}
                className="grid gap-x-8 gap-y-1 px-[18px] py-4 hover:bg-noche-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white lg:grid-cols-[minmax(0,1fr)_300px] lg:items-center lg:px-8 lg:py-5"
              >
                <span
                  className={`min-w-0 font-display leading-[1.05] font-semibold tracking-[-0.02em] break-words text-white ${
                    i === 0 ? 'text-[34px] lg:text-[52px]' : 'text-[26px] lg:text-[32px]'
                  }`}
                >
                  {nombreEnFrase(campeon)}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5 text-[15px] text-pizarra-400">
                  <span className="font-medium text-white">{nombre}</span>
                  {termino && <ConCifras>{cuando(termino)}</ConCifras>}
                  {campeonDelConsuelo && (
                    <span>
                      {nombreCuadroConsuelo}: {nombreEnFrase(campeonDelConsuelo)}
                    </span>
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Tarjeta>
    </section>
  );
}
