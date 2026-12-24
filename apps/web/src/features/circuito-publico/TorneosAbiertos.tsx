import { rutaDelTorneo, type TorneoAbierto } from '@setpoint/shared';
import { BarraDeMarcas } from '../../components/BarraDeMarcas';
import { BotonLink } from '../../components/Boton';
import { ConCifras, Numero } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import { cuandoCierra, importe, lugaresLibres } from '../torneo-publico/convocatoria';

function lugares(torneo: TorneoAbierto) {
  const libres = lugaresLibres(torneo);
  if (libres === 0) return torneo.tieneListaEspera ? 'No quedan lugares. Te podés anotar en la lista de espera.' : 'No quedan lugares.';
  return `${libres === 1 ? 'Queda 1 lugar' : `Quedan ${libres} lugares`} de ${torneo.cupo}.`;
}

// Los torneos en los que te podés anotar: es a lo que más se viene, y por eso van primeros.
export function TorneosAbiertos({ slug, torneos }: { slug: string; torneos: TorneoAbierto[] }) {
  return (
    <section aria-labelledby="abiertos" className="flex flex-col gap-3">
      <h2 id="abiertos" className="text-xl font-semibold tracking-[-0.01em]">
        Inscripción abierta
      </h2>
      <ul className={`grid gap-3 lg:gap-4 ${torneos.length > 1 ? 'lg:grid-cols-2' : ''}`}>
        {torneos.map((torneo) => (
          <li key={torneo.id}>
            <Tarjeta className="flex h-full flex-col gap-4 p-[18px] lg:p-6">
              <div className="flex flex-col gap-1">
                <h3 className="text-[19px] leading-tight font-semibold tracking-[-0.01em]">{torneo.nombre}</h3>
                {torneo.cierreInscripcion && (
                  <ConCifras className="text-[15px] text-pizarra-500">{cuandoCierra(torneo.cierreInscripcion)}</ConCifras>
                )}
              </div>
              <div className="flex flex-col gap-2">
                <BarraDeMarcas
                  rotulo={`${torneo.ocupados} de ${torneo.cupo} lugares ocupados`}
                  tramos={[
                    { cantidad: Math.min(torneo.ocupados, torneo.cupo), estado: 'hecho' },
                    { cantidad: lugaresLibres(torneo), estado: 'pendiente' },
                  ]}
                />
                <ConCifras className="text-[15px] text-pizarra-700">{lugares(torneo)}</ConCifras>
              </div>
              <div className="mt-auto flex items-center justify-between gap-3">
                {torneo.precio === 0 ? (
                  <span className="text-[19px] font-medium">Gratis</span>
                ) : (
                  <Numero className="text-[19px] font-medium">{importe(torneo.precio)}</Numero>
                )}
                <BotonLink to={rutaDelTorneo(slug, torneo)} variante="principal" className="h-11" aria-label={`Ver ${torneo.nombre}`}>
                  Ver el torneo
                </BotonLink>
              </div>
            </Tarjeta>
          </li>
        ))}
      </ul>
    </section>
  );
}
