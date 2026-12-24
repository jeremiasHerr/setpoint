import type { EventoDeCoordinacion } from '@setpoint/shared';
import { ConCifras } from '../../components/Numero';
import { diaConSemanaCorto, elDiaCorto, elDiaYHora } from '../torneos/texto';

type Props = {
  eventos: EventoDeCoordinacion[];
  // Los dos del partido, como los nombra la carga: primero el jugador A.
  nombres: string[];
};

function loQuePaso(evento: EventoDeCoordinacion, quien: string) {
  if (evento.tipo === 'plazo_extendido') return `${quien} extendió el plazo hasta el ${diaConSemanaCorto(evento.ultimoDia!)}`;
  const fecha = `${elDiaYHora(evento.fechaAcordada!).replace(' · ', ' a las ')}${evento.sede ? `, en ${evento.sede}` : ''}`;
  if (evento.tipo === 'anotada') return `${quien} anotó el ${fecha}`;
  if (evento.tipo === 'confirmada') return `${quien} confirmó el ${fecha}`;
  return `${quien} ${evento.tipo === 'cambiada' ? 'la cambió al' : 'reprogramó para el'} ${fecha}`;
}

// En un W.O. gana quien estuvo disponible, y lo decide la organización con lo que pasó
// (02-dominio §8.4): quién anotó qué fecha, quién la cambió y quién no la confirmó.
export function ComoCoordinaron({ eventos, nombres }: Props) {
  const nombreDe = (quien: EventoDeCoordinacion['quien']) =>
    ({ jugadorA: nombres[0], jugadorB: nombres[1], organizacion: 'La organización' })[quien ?? 'organizacion'];
  const quienFue = (evento: EventoDeCoordinacion) => (evento.quien ? nombreDe(evento.quien) : 'Uno de los dos');

  // Lo que carga la organización ya queda confirmado (decisión 064).
  const ultima = eventos.filter((e) => e.tipo !== 'plazo_extendido').at(-1);
  const sinConfirmar =
    ultima && ultima.tipo !== 'confirmada' && ultima.quien !== 'organizacion'
      ? ultima.quien
        ? `${nombreDe(ultima.quien === 'jugadorA' ? 'jugadorB' : 'jugadorA')} no la confirmó.`
        : 'El otro no la confirmó.'
      : null;

  return (
    <section aria-labelledby="como-coordinaron" className="flex flex-col gap-2 rounded-xl bg-niebla px-4 py-3">
      <h3 id="como-coordinaron" className="text-[13px] font-semibold text-pizarra-500">
        Cómo coordinaron
      </h3>
      {!ultima && <p className="text-[15px]">Ninguno de los dos anotó una fecha.</p>}
      {eventos.length > 0 && (
        <ol className="flex flex-col gap-1.5">
          {eventos.map((evento, i) => (
            <li key={i} className="flex items-baseline justify-between gap-3 text-[15px]">
              <ConCifras>{loQuePaso(evento, quienFue(evento))}</ConCifras>
              <ConCifras className="shrink-0 text-[13px] text-pizarra-500">{elDiaCorto(evento.cuando)}</ConCifras>
            </li>
          ))}
        </ol>
      )}
      {sinConfirmar && <p className="text-[15px] font-semibold">{sinConfirmar}</p>}
      <p className="text-[13px] text-pizarra-500">Es lo que quedó anotado en Setpoint. Lo que hablaron por WhatsApp no figura.</p>
    </section>
  );
}
