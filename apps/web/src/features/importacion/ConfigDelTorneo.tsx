import {
  entranAlCampeonatoPorElPuestoSiguiente,
  jugadoresPorGrupoDeLasZonas,
  puestoSiguiente,
  type Formato,
  type TorneoDetectado,
} from '@setpoint/shared';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { MensajeError } from '../../components/Aviso';
import { Campo } from '../../components/Campo';
import { Interruptor } from '../../components/Interruptor';
import { ConCifras, Numero } from '../../components/Numero';
import { Selector } from '../../components/Selector';
import { aEntero, diaYMes, hoy } from '../torneos/texto';
import {
  nombreDelTorneo,
  partidosParaJugar,
  sePuedeCrearTorneo,
  torneoQueYaExiste,
  type CircuitoDelTorneo,
  type EleccionDeTorneo,
} from './decisiones';

// Lo que se puede editar de un torneo leído de una planilla de zonas antes de crearlo: los valores por
// defecto son los de la planilla y los de POLENTA, y son los mismos campos que Nuevo torneo.

type Props = {
  torneo: TorneoDetectado;
  eleccion: EleccionDeTorneo;
  // Cómo llama el circuito a su cuadro consuelo.
  nombreConsuelo: string;
  circuito: CircuitoDelTorneo;
  // Cómo queda el torneo con lo elegido: de ahí salen las fechas de las rondas.
  formato: Formato;
  alCambiar: (cambio: Partial<EleccionDeTorneo>) => void;
};

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

function Fila({ id, titulo, detalle, encendido, deshabilitado, alCambiar }: {
  id: string;
  titulo: string;
  detalle?: ReactNode;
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

// Las fechas de las rondas que siguen a las zonas, en una línea: la final es una estimación.
function cronogramaEnUnaLinea(formato: Formato) {
  const rondas = formato.cronograma.filter((r) => r.nombre !== 'grupos' && r.hasta);
  if (rondas.length === 0) return null;
  const partes = rondas.map((r, i) => (i === rondas.length - 1 ? `${r.nombre} ~${diaYMes(r.hasta!)}` : `${r.nombre} hasta el ${diaYMes(r.hasta!)}`));
  return `Después: ${partes.join(' · ')}`;
}

export function ConfigDelTorneo({ torneo, eleccion, nombreConsuelo, circuito, formato, alCambiar }: Props) {
  const id = `torneo-${torneo.hojaId}`;
  const existente = torneoQueYaExiste(torneo, eleccion);
  const puedeCrearse = sePuedeCrearTorneo(torneo, eleccion);
  const tamanos = torneo.zonas.map((z) => z.jugadores.length);
  // Los que clasifican dejan al menos a uno en la zona, y la planilla importada admite hasta 3 (la API lo valida).
  const maximoClasificados = Math.min(3, jugadoresPorGrupoDeLasZonas(tamanos) - 1);
  const entran = entranAlCampeonatoPorElPuestoSiguiente(tamanos, eleccion.clasificanPorGrupo, true);
  const { plural: puesto } = puestoSiguiente(eleccion.clasificanPorGrupo);
  const paraJugar = partidosParaJugar(torneo);
  const { sinJugar, noSePudieron } = torneo.partidosSinResultado;
  const fechaPasada = !!eleccion.zonasHasta && eleccion.zonasHasta < hoy();
  const cronograma = eleccion.zonasHasta && !fechaPasada ? cronogramaEnUnaLinea(formato) : null;

  // Por qué no se puede crear: que ya exista, con el camino a ese torneo, o lo que impide la planilla.
  const detalle: ReactNode = existente ? (
    <>
      Ya existe <ConCifras className="font-medium text-noche">{nombreDelTorneo(torneo, existente.categoria)}</ConCifras>.{' '}
      <Link
        to={`/torneos/${existente.id}/tablero`}
        className="rounded-control font-medium text-noche underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche"
      >
        Abrirlo
      </Link>
    </>
  ) : (
    (torneo.impedimento ?? undefined)
  );

  return (
    <div className="flex flex-col gap-4 rounded-tarjeta border border-linea bg-niebla p-4">
      <Fila
        id={`${id}-crear`}
        titulo="Crear este torneo"
        detalle={puedeCrearse ? undefined : detalle}
        encendido={eleccion.crear && puedeCrearse}
        deshabilitado={!puedeCrearse}
        alCambiar={(crear) => alCambiar({ crear })}
      />

      {/* Lo que la planilla no dice y hace falta para crearlo (decisión 170). */}
      {eleccion.crear && (!torneo.categoria || (circuito.usaRanking && !torneo.etapa)) && (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {!torneo.categoria && (
            <div className="flex flex-col gap-2">
              <Selector
                id={`${id}-categoria`}
                rotulo="Categoría"
                value={eleccion.categoria ?? ''}
                onChange={(e) => alCambiar({ categoria: e.target.value || null })}
              >
                <option value="">Elegí la categoría</option>
                {circuito.categorias.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Selector>
              <p className="text-[13px] text-pizarra-500">La planilla no dice la categoría.</p>
            </div>
          )}
          {circuito.usaRanking && !torneo.etapa && (
            <div className="flex flex-col gap-2">
              <Selector
                id={`${id}-etapa`}
                rotulo="Torneo del calendario"
                value={eleccion.etapa ?? ''}
                onChange={(e) => alCambiar({ etapa: e.target.value || null })}
              >
                <option value="">Ninguno</option>
                {circuito.etapas.map((e) => (
                  <option key={e} value={e}>
                    {e}
                  </option>
                ))}
              </Selector>
              <p className="text-[13px] text-pizarra-500">La planilla no dice de cuál es. Si lo elegís, suma a su casillero del ranking.</p>
            </div>
          )}
        </div>
      )}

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
              onChange={(e) => alCambiar({ clasificanPorGrupo: aEntero(e.target.value, maximoClasificados) })}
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
                . Cada uno figura en su zona.
              </p>
              <Campo
                id={`${id}-hasta`}
                rotulo="Las zonas se juegan hasta"
                type="date"
                className="max-w-[260px]"
                value={eleccion.zonasHasta ?? ''}
                onChange={(e) => alCambiar({ zonasHasta: e.target.value || null })}
                aria-invalid={fechaPasada ? true : undefined}
                aria-describedby={fechaPasada ? `${id}-hasta-error` : undefined}
                ayuda={
                  <>
                    Es la fecha límite de los <Numero>{paraJugar}</Numero> partidos que quedan abiertos.
                  </>
                }
              />
              <MensajeError id={`${id}-hasta-error`}>{fechaPasada ? 'La fecha ya pasó: elegí una de hoy en adelante' : undefined}</MensajeError>
              {cronograma && <ConCifras className="text-[13px] text-pizarra-700">{cronograma}</ConCifras>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
