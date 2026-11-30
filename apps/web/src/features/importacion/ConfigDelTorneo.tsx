import {
  entranAlCampeonatoPorElPuestoSiguiente,
  JUGADORES_POR_GRUPO,
  puestoSiguiente,
  type TorneoDetectado,
} from '@setpoint/shared';
import { Campo } from '../../components/Campo';
import { Interruptor } from '../../components/Interruptor';
import { Numero } from '../../components/Numero';
import { aEntero } from '../torneos/texto';
import { partidosParaJugar, type EleccionDeTorneo } from './decisiones';

// Lo que se puede editar de un torneo leído de una planilla de zonas antes de crearlo: los valores por
// defecto son los de la planilla y los de POLENTA, y son los mismos campos que Nuevo torneo.

type Props = {
  torneo: TorneoDetectado;
  eleccion: EleccionDeTorneo;
  // Cómo llama el circuito a su cuadro consuelo.
  nombreConsuelo: string;
  alCambiar: (cambio: Partial<EleccionDeTorneo>) => void;
};

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

function Fila({ id, titulo, detalle, encendido, deshabilitado, alCambiar }: {
  id: string;
  titulo: string;
  detalle?: string;
  encendido: boolean;
  deshabilitado?: boolean;
  alCambiar: (encendido: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex flex-col gap-[3px]">
        <h4 id={id} className="text-[15px] font-medium">
          {titulo}
        </h4>
        {detalle && <p className="text-sm text-pizarra-500">{detalle}</p>}
      </div>
      <Interruptor encendido={encendido} alCambiar={alCambiar} aria-labelledby={id} disabled={deshabilitado} className="disabled:opacity-50" />
    </div>
  );
}

export function ConfigDelTorneo({ torneo, eleccion, nombreConsuelo, alCambiar }: Props) {
  const id = `torneo-${torneo.hojaId}`;
  const puedeCrearse = torneo.impedimento === null;
  const tamanos = torneo.zonas.map((z) => z.jugadores.length);
  const entran = entranAlCampeonatoPorElPuestoSiguiente(tamanos, eleccion.clasificanPorGrupo, true);
  const { plural: puesto } = puestoSiguiente(eleccion.clasificanPorGrupo);
  const paraJugar = partidosParaJugar(torneo);
  const { sinJugar, noSePudieron } = torneo.partidosSinResultado;

  return (
    <div className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-niebla p-4">
      <Fila
        id={`${id}-crear`}
        titulo="Crear este torneo"
        detalle={puedeCrearse ? undefined : torneo.impedimento ?? undefined}
        encendido={eleccion.crear && puedeCrearse}
        deshabilitado={!puedeCrearse}
        alCambiar={(crear) => alCambiar({ crear })}
      />

      {eleccion.crear && puedeCrearse && (
        <>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <Campo
              id={`${id}-clasificados`}
              rotulo="Clasifican a Campeonato"
              numerico
              inputMode="numeric"
              sufijo="por zona"
              value={eleccion.clasificanPorGrupo || ''}
              onChange={(e) => alCambiar({ clasificanPorGrupo: aEntero(e.target.value, JUGADORES_POR_GRUPO - 1) })}
              ayuda={`Cuántos de cada zona pasan a Campeonato, desde arriba de la tabla. Los demás siguen en ${nombreConsuelo}.`}
            />
            <Campo
              id={`${id}-ronda`}
              rotulo="Plazo de cada ronda"
              numerico
              inputMode="numeric"
              sufijo="días"
              value={eleccion.plazoPorRondaDias || ''}
              onChange={(e) => alCambiar({ plazoPorRondaDias: aEntero(e.target.value, 30) })}
              ayuda="Cuánto tiene cada ronda de los cuadros para jugarse, desde que se arman."
            />
          </div>

          <Fila
            id={`${id}-consuelo`}
            titulo={nombreConsuelo}
            detalle="Los que no clasifican siguen jugando en un segundo cuadro."
            encendido={eleccion.tieneComplementaria}
            alCambiar={(tieneComplementaria) => alCambiar({ tieneComplementaria })}
          />

          {entran > 0 && (
            <Fila
              id={`${id}-completar`}
              titulo={`Completar el Campeonato con los mejores ${puesto}`}
              detalle={
                torneo.mejoresTerceros
                  ? 'La planilla trae la tabla de mejores terceros.'
                  : 'Si los clasificados no llenan el cuadro, entran en lugar de dejar byes.'
              }
              encendido={eleccion.completarCampeonato}
              alCambiar={(completarCampeonato) => alCambiar({ completarCampeonato })}
            />
          )}

          {paraJugar > 0 && (
            <div className="flex flex-col gap-2.5">
              <p className="text-[15px] font-medium">
                {plural(paraJugar, 'partido queda', 'partidos quedan')} sin resultado
                {sinJugar > 0 && noSePudieron.length > 0
                  ? `: ${plural(sinJugar, 'sin jugar', 'sin jugar')} y ${plural(noSePudieron.length, 'que no se pudo cargar', 'que no se pudieron cargar')}`
                  : noSePudieron.length > 0
                    ? `: ${noSePudieron.length === 1 ? 'no se pudo cargar' : 'no se pudieron cargar'}`
                    : ': todavía no se jugaron'}
                .
              </p>
              {noSePudieron.length > 0 && (
                <ul className="flex flex-col gap-1">
                  {noSePudieron.map((p) => (
                    <li key={`${p.zona}-${p.jugadores.join('-')}`} className="text-[13px] text-pizarra-700">
                      <span className="font-medium">Zona {p.zona}</span> · {p.jugadores.join(' y ')}: {p.motivo}. Este partido queda sin resultado:
                      cargalo a mano desde Cargar resultado.
                    </li>
                  ))}
                </ul>
              )}
              <Campo
                id={`${id}-hasta`}
                rotulo="Las zonas se juegan hasta"
                type="date"
                className="max-w-[260px]"
                value={eleccion.zonasHasta ?? ''}
                onChange={(e) => alCambiar({ zonasHasta: e.target.value || null })}
                ayuda={
                  <>
                    Es la fecha límite de los <Numero>{paraJugar}</Numero> partidos que quedan abiertos.
                  </>
                }
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
