import type { EnListaDeEspera, InscripcionDelTorneo } from '@setpoint/shared';
import { MensajeError } from '../../components/Aviso';
import { useState } from 'react';
import { ConCifras } from '../../components/Numero';
import { Tarjeta } from '../../components/Tarjeta';
import { soyTitular } from '../auth/sesion';
import { EnlaceParaRevisar } from '../revisiones/piezas';
import { diaCorto } from '../torneos/texto';
import { BotonAccion } from './BotonAccion';
import { textoDelError } from './errores';
import { DarDeBaja } from './DarDeBaja';
import { cuandoVence, nombreDelMedio } from './texto';
import { useDarDeBaja, useRecordarPago } from './useInscripciones';
import { NombreJugador } from '../../components/NombreJugador';

// En el celular, el estado lo dicen el filtro y el punto: la fecha y el medio van debajo del nombre, y la acción a la derecha.
const COLUMNAS = 'grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_120px_130px_130px_130px]';

type Props = {
  slug: string;
  torneoId: number;
  inscripciones: InscripcionDelTorneo[];
  // Dar de baja, hasta que se confirma el sorteo (decisión 077).
  sePuedeDarDeBaja: boolean;
  primeroEnEspera: EnListaDeEspera | null;
  horasReserva: number;
  vacio: string;
  pie?: string;
};

const vencida = ({ reservaVence }: InscripcionDelTorneo) => reservaVence !== null && new Date(reservaVence) <= new Date();

// Lo que va en la columna de fecha: el día en que se inscribió o, si reserva, cuándo vence.
function fechaDe({ estado, fecha, reservaVence }: InscripcionDelTorneo) {
  if (estado === 'pagada' || reservaVence === null) return { texto: diaCorto(fecha), urgente: false };
  return cuandoVence(reservaVence);
}

// Las inscripciones que ocupan un lugar: las pagadas, que se pueden dar de baja, y las reservas,
// a las que se les puede recordar el pago (estados 1, 3 y 4 de docs/pantallas/organizador/inscripciones.html).
export function TablaInscriptos({ slug, torneoId, inscripciones, sePuedeDarDeBaja, primeroEnEspera, horasReserva, vacio, pie }: Props) {
  const [enBaja, setEnBaja] = useState<InscripcionDelTorneo | null>(null);
  const [recordadas, setRecordadas] = useState<Set<number>>(new Set());
  const baja = useDarDeBaja(slug, torneoId);
  const recordar = useRecordarPago(slug, torneoId);

  return (
    <div className="flex flex-col gap-3">
      {recordar.error && <MensajeError>{textoDelError(recordar.error)}</MensajeError>}
      <Tarjeta className="flex flex-col overflow-hidden">
        <div className={`grid gap-x-3 border-b border-linea bg-niebla px-4 py-[11px] md:gap-x-1 md:px-[18px] ${COLUMNAS}`}>
          <span className="text-xs text-pizarra-500">jugador</span>
          <span className="hidden text-[12.5px] font-medium text-noche md:block">estado</span>
          <span className="hidden text-[12.5px] font-medium text-noche md:block">medio</span>
          <span className="hidden text-[12.5px] font-medium text-noche md:block">fecha</span>
          <span />
        </div>

        {inscripciones.length === 0 ? (
          <p className="px-4 py-4 text-sm md:px-[18px] text-pizarra-500">{vacio}</p>
        ) : (
          <ul>
            {inscripciones.map((inscripcion) => {
              const pagada = inscripcion.estado === 'pagada';
              const fecha = fechaDe(inscripcion);
              const recordada = recordadas.has(inscripcion.id);
              return (
                <li
                  key={inscripcion.id}
                  className={`grid min-h-14 items-center gap-x-3 border-b border-linea-suave px-4 py-2 md:gap-x-1 md:px-[18px] md:py-1.5 ${COLUMNAS} ${
                    pagada ? '' : 'bg-niebla'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span className={`size-[7px] shrink-0 rounded-full ${pagada ? 'bg-lona-texto' : 'bg-pizarra-400'}`} />
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <div className="flex min-w-0 flex-wrap items-center gap-x-[9px] gap-y-1">
                        <NombreJugador jugador={inscripcion} className={`text-[15px] ${pagada ? 'font-medium' : ''}`} />
                        {/* La resuelve el titular, en Jugadores (decisión 227). */}
                        {inscripcion.revision && soyTitular() && <EnlaceParaRevisar jugadorId={inscripcion.jugadorId} />}
                      </div>
                      <ConCifras className={`text-[13px] md:hidden ${fecha.urgente ? 'text-rojo-texto' : 'text-pizarra-500'}`}>
                        {fecha.texto + (pagada && inscripcion.medio ? ` · ${nombreDelMedio[inscripcion.medio]}` : '')}
                      </ConCifras>
                      {inscripcion.deLaListaDeEspera && (
                        <span className="truncate text-[13px] text-pizarra-500">de la lista de espera</span>
                      )}
                    </div>
                  </div>
                  <span className={`hidden text-sm md:block ${pagada ? '' : 'text-pizarra-700'}`}>{pagada ? 'Pagada' : 'Reservando'}</span>
                  <span className="hidden text-[13px] text-pizarra-500 md:block">
                    {inscripcion.medio ? nombreDelMedio[inscripcion.medio] : '—'}
                  </span>
                  <ConCifras className={`hidden text-[13px] whitespace-nowrap md:block ${fecha.urgente ? 'text-rojo-texto' : 'text-pizarra-500'}`}>
                    {fecha.texto}
                  </ConCifras>
                  <div className="flex justify-end">
                    {pagada && sePuedeDarDeBaja && (
                      <BotonAccion onClick={() => setEnBaja(inscripcion)} aria-haspopup="dialog">
                        Dar de baja
                      </BotonAccion>
                    )}
                    {/* Una reserva vencida se libera sola en menos de un minuto: no hay nada que recordar. */}
                    {!pagada && !vencida(inscripcion) && (
                      <BotonAccion
                        onClick={() =>
                          recordar.mutate(inscripcion.id, {
                            onSuccess: () => setRecordadas((antes) => new Set(antes).add(inscripcion.id)),
                          })
                        }
                        disabled={recordada || recordar.isPending}
                      >
                        {recordada ? 'Recordado' : recordar.isPending && recordar.variables === inscripcion.id ? 'Mandando…' : 'Recordarle'}
                      </BotonAccion>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {pie && <p className="border-t border-linea bg-niebla px-4 py-[13px] md:px-[18px] text-[13px] leading-normal text-pizarra-500">{pie}</p>}
      </Tarjeta>

      <DarDeBaja
        inscripcion={enBaja}
        primeroEnEspera={primeroEnEspera}
        horasReserva={horasReserva}
        enCurso={baja.isPending}
        error={baja.error}
        alCancelar={() => {
          baja.reset();
          setEnBaja(null);
        }}
        alConfirmar={(devolucion) =>
          enBaja && baja.mutate({ inscripcionId: enBaja.id, devolucion }, { onSuccess: () => setEnBaja(null) })
        }
      />
    </div>
  );
}
