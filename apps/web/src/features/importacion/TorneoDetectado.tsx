import type { TorneoDetectado as DatosDelTorneo, ZonaDetectada as DatosDeZona } from '@setpoint/shared';
import { Aviso } from '../../components/Aviso';
import { ConCifras } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import { ZonaDetectada } from './ZonaDetectada';

// Una planilla de zonas de un torneo en curso, leída y auditada. Por ahora solo se muestra: crear el
// torneo con sus partidos llega en la próxima versión.

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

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
  // El lote trae solo zonas: no hay ranking que se importe al confirmar, y el aviso no lo nombra.
  soloZonas: boolean;
};

export function TorneoDetectado({ torneo, soloZonas }: Props) {
  const titulo = [torneo.edicion ?? (torneo.titulo || torneo.archivoNombre), torneo.categoria].filter(Boolean).join(' · ');
  const numeroDe = (zona: DatosDeZona) => torneo.zonas.indexOf(zona) + 1;
  const paraRevisar = torneo.zonas.filter((z) => z.estado === 'para_revisar');
  const solas = torneo.zonas.filter((z) => z.estado === 'segura');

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
        {torneo.mejoresCuartos && <p className="text-[13px] text-pizarra-700">Trae la tabla de mejores cuartos</p>}
        <p className="text-sm font-medium">
          <ConCifras>{quePasaConLasZonas(torneo)}</ConCifras>
        </p>
      </div>

      <Aviso>
        {soloZonas
          ? 'Por ahora solo leemos el torneo: crearlo con sus partidos llega en la próxima versión.'
          : 'Por ahora solo leemos el torneo. Al confirmar se importa el ranking; el torneo con sus partidos llega en la próxima versión.'}
      </Aviso>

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
    </Tarjeta>
  );
}
