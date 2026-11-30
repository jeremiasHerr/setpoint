import type { TorneoDetectado as DatosDelTorneo, ZonaDetectada as DatosDeZona } from '@setpoint/shared';
import { ConCifras } from '../../components/Numero';
import { Selector } from '../../components/Selector';
import { Tarjeta } from '../../components/Tarjeta';
import { ConfigDelTorneo } from './ConfigDelTorneo';
import type { EleccionDeTorneo } from './decisiones';
import { ZonaDetectada } from './ZonaDetectada';

// Una planilla de zonas de un torneo en curso, leída y auditada: se muestra con lo que se va a crear
// (los valores, editables, y los jugadores a confirmar) y, al confirmar la importación, se crea.

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

// "a, b y c", sin las partes vacías: un conteo en 0 no se nombra.
function enumerar(partes: (string | null)[]) {
  const llenas = partes.filter((p): p is string => p !== null);
  return llenas.length <= 1 ? llenas.join('') : `${llenas.slice(0, -1).join(', ')} y ${llenas.at(-1)}`;
}

function tamanoDeZonas(torneo: DatosDelTorneo) {
  const tamanos = [...new Set(torneo.zonas.map((z) => z.jugadores.length))].sort();
  return tamanos.length === 0 ? '' : ` de ${tamanos.join(' y ')}`;
}

function quePasaConLasZonas({ zonasSeguras, zonasARevisar }: DatosDelTorneo) {
  return [
    zonasSeguras > 0 && plural(zonasSeguras, 'zona entra sola', 'zonas entran solas'),
    zonasARevisar > 0 && `${zonasARevisar} para revisar`,
  ]
    .filter((p) => p !== false)
    .join(' · ');
}

function Problemas({ problemas }: { problemas: string[] }) {
  if (problemas.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1">
      {problemas.map((p) => (
        <li key={p} className="text-[13px] font-medium text-noche">
          <ConCifras>{p}</ConCifras>
        </li>
      ))}
    </ul>
  );
}

type Props = {
  torneo: DatosDelTorneo;
  eleccion: EleccionDeTorneo;
  // Cómo llama el circuito a su cuadro consuelo.
  nombreConsuelo: string;
  alCambiar: (cambio: Partial<EleccionDeTorneo>) => void;
};

export function TorneoDetectado({ torneo, eleccion, nombreConsuelo, alCambiar }: Props) {
  const titulo = [torneo.edicion ?? (torneo.titulo || torneo.archivoNombre), torneo.categoria].filter(Boolean).join(' · ');
  const numeroDe = (zona: DatosDeZona) => torneo.zonas.indexOf(zona) + 1;
  const paraRevisar = torneo.zonas.filter((z) => z.estado === 'para_revisar');
  const solas = torneo.zonas.filter((z) => z.estado === 'segura');
  const seCrea = eleccion.crear && torneo.impedimento === null;
  const { vinculados, nuevos, aRevisar } = torneo.jugadoresDelTorneo;

  if (torneo.error) {
    return (
      <Tarjeta className="flex flex-col gap-2.5 p-[18px]">
        <h3 className="text-[17px] font-semibold">
          <ConCifras>{titulo}</ConCifras>
        </h3>
        <p className="text-sm text-pizarra-500">{torneo.archivoNombre}</p>
        <p className="text-[15px] font-medium">No pudimos leer este torneo: {torneo.error}</p>
        <Problemas problemas={torneo.problemas} />
      </Tarjeta>
    );
  }

  return (
    <Tarjeta className="flex flex-col gap-4 p-[18px]">
      <div className="flex flex-col gap-1">
        <h3 className="text-[17px] font-semibold">
          <ConCifras>{titulo}</ConCifras>
        </h3>
        <p className="text-sm text-pizarra-700">
          <ConCifras>
            {`${plural(torneo.cantidadDeZonas, 'zona', 'zonas')}${tamanoDeZonas(torneo)} · ${plural(torneo.jugadores, 'jugador', 'jugadores')} · ${torneo.jugados} de ${torneo.partidos} partidos jugados`}
          </ConCifras>
        </p>
        {(torneo.etapa || torneo.categoria) && (
          <p className="text-[13px] text-pizarra-500">
            {[
              torneo.etapa && `Torneo del calendario: ${torneo.etapa}${torneo.etapaExiste ? '' : ' (no está en tu circuito)'}`,
              torneo.categoria && `Categoría: ${torneo.categoria}${torneo.categoriaExiste ? '' : ' (no está en tu circuito)'}`,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        )}
        {torneo.mejoresTerceros && <p className="text-[13px] text-pizarra-700">Trae la tabla de mejores terceros</p>}
        <p className="text-sm font-medium">
          <ConCifras>{quePasaConLasZonas(torneo)}</ConCifras>
        </p>
      </div>

      <ConfigDelTorneo torneo={torneo} eleccion={eleccion} nombreConsuelo={nombreConsuelo} alCambiar={alCambiar} />

      {/* Sin crearlo, la tarjeta queda atenuada: se puede seguir leyendo lo que traía la planilla. */}
      <div className={`flex flex-col gap-4 ${seCrea ? '' : 'opacity-60'}`}>
        {seCrea && (
          <p className="text-sm text-pizarra-700">
            <ConCifras>
              {`${enumerar([
                vinculados > 0 ? `${plural(vinculados, 'jugador ya está', 'jugadores ya están')} en tu padrón` : null,
                nuevos > 0 ? plural(nuevos, vinculados > 0 ? 'se da de alta' : 'jugador se da de alta', vinculados > 0 ? 'se dan de alta' : 'jugadores se dan de alta') : null,
                aRevisar.length > 0 ? `${aRevisar.length} para confirmar` : null,
              ])}.`}
            </ConCifras>
          </p>
        )}

        {seCrea && aRevisar.length > 0 && (
          <section className="flex flex-col gap-3" aria-label="Jugadores para confirmar">
            <h4 className="text-[15px] font-semibold">Jugadores para confirmar</h4>
            <ul className="flex flex-col gap-3">
              {aRevisar.map((j) => (
                <li key={j.clave} className="flex flex-col gap-1.5">
                  <Selector
                    id={`torneo-${torneo.hojaId}-jugador-${j.clave}`}
                    rotulo={`${j.enLaPlanilla} · zona ${j.zona}`}
                    value={eleccion.jugadores[j.clave] === undefined ? '' : String(eleccion.jugadores[j.clave])}
                    onChange={(e) => {
                      const resto = { ...eleccion.jugadores };
                      delete resto[j.clave];
                      const valor = e.target.value;
                      alCambiar({ jugadores: valor === '' ? resto : { ...resto, [j.clave]: valor === 'nuevo' ? 'nuevo' : Number(valor) } });
                    }}
                  >
                    <option value="">Elegí a quién corresponde</option>
                    {j.candidatos.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nombre} {c.apellido}
                        {c.categoria ? ` · ${c.categoria}` : ''}
                      </option>
                    ))}
                    <option value="nuevo">Es un jugador nuevo</option>
                  </Selector>
                  <p className="text-[13px] text-pizarra-500">{j.motivo}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        <Problemas problemas={torneo.problemas} />

        {paraRevisar.map((z) => (
          <ZonaDetectada key={numeroDe(z)} zona={z} numero={numeroDe(z)} />
        ))}

        {solas.length > 0 && (
          <details className="flex flex-col">
            <summary className="cursor-pointer self-start rounded-control text-sm font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche">
              <ConCifras>{solas.length === 1 ? 'Ver la zona que entra sola' : `Ver las ${solas.length} zonas que entran solas`}</ConCifras>
            </summary>
            <div className="mt-3 flex flex-col gap-4">
              {solas.map((z) => (
                <ZonaDetectada key={numeroDe(z)} zona={z} numero={numeroDe(z)} />
              ))}
            </div>
          </details>
        )}
      </div>
    </Tarjeta>
  );
}
