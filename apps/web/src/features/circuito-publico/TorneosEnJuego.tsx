import type { TorneoEnJuego } from '@setpoint/shared';
import { Link } from 'react-router-dom';
import { BarraDeMarcas } from '../../components/BarraDeMarcas';
import { IconoEntrar } from '../../components/Iconos';
import { ConCifras } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';

const enQueEsta = ({ momento, jugados, partidos }: TorneoEnJuego) =>
  momento === 'sorteo' ? 'Falta sortear las zonas' : `${momento === 'zonas' ? 'En las zonas' : 'En los cuadros'}, ${jugados} de ${partidos} partidos`;

// Los torneos que ya cerraron la inscripción. Cada uno lleva a su página en vivo (F10).
export function TorneosEnJuego({ slug, torneos }: { slug: string; torneos: TorneoEnJuego[] }) {
  return (
    <section aria-labelledby="en-juego" className="flex min-w-0 flex-1 flex-col gap-3">
      <h2 id="en-juego" className="text-xl font-semibold tracking-[-0.01em]">
        Se está jugando
      </h2>
      <Tarjeta className="overflow-hidden">
        <ul>
          {torneos.map((torneo) => (
            <li key={torneo.id} className="border-t border-linea-suave first:border-t-0">
              <Link
                to={`/c/${slug}/torneos/${torneo.id}/en-vivo`}
                className="flex items-center gap-4 px-[18px] py-4 hover:bg-niebla focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-noche lg:px-6"
              >
                <span className="flex min-w-0 flex-1 flex-col gap-2">
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[17px] leading-snug font-semibold">{torneo.nombre}</span>
                    <ConCifras className="text-[15px] text-pizarra-500">{enQueEsta(torneo)}</ConCifras>
                  </span>
                  {torneo.partidos > 0 && (
                    <BarraDeMarcas
                      rotulo={`${torneo.jugados} de ${torneo.partidos} partidos jugados`}
                      tramos={[
                        { cantidad: torneo.jugados, estado: 'hecho' },
                        { cantidad: torneo.partidos - torneo.jugados, estado: 'pendiente' },
                      ]}
                    />
                  )}
                </span>
                <IconoEntrar className="size-5 text-pizarra-500" />
              </Link>
            </li>
          ))}
        </ul>
      </Tarjeta>
    </section>
  );
}
