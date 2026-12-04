import type { PanelDelCircuito, PartidoDeLaSemana } from '@setpoint/shared';
import { ConCifras, Numero } from '../../components/Numero';
import { nombreDeRonda } from '../resultados/resultado';
import { diaConSemana, diaConSemanaCorto, laHora } from '../torneos/texto';
import { CuadritoDeEtapa } from './EtiquetaDeEtapa';
import type { Hito } from './tiposDeInicio';

const diaEnArgentina = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });

// Los 7 días de la tira, a partir de 'AAAA-MM-DD'. En UTC, para que no se corran por zona horaria.
function sieteDias(desde: string) {
  const [anio, mes, dia] = desde.split('-').map(Number);
  return Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(anio, mes - 1, dia + i)).toISOString().slice(0, 10));
}

// "W. Arias": la inicial del nombre alcanza dentro de una columna angosta.
const corto = ({ nombre, apellido }: { nombre: string; apellido: string }) => `${nombre.charAt(0)}. ${apellido}`;

function Dia({ dia, hoy, partidos, hitos }: { dia: string; hoy: boolean; partidos: PartidoDeLaSemana[]; hitos: Hito[] }) {
  const [nombre, numero] = diaConSemanaCorto(dia).split(' ');
  return (
    <div
      className={`grid grid-cols-[64px_minmax(0,1fr)] gap-x-2.5 border-t border-linea p-3 first:border-t-0 lg:flex lg:min-h-48 lg:flex-col lg:gap-2.5 lg:border-t-0 lg:border-l lg:px-3.5 lg:pt-3.5 lg:pb-5 lg:first:border-l-0 ${hoy ? 'bg-niebla' : ''}`}
    >
      <div className="flex flex-col items-start gap-1 text-[14.5px] font-medium lg:flex-row lg:items-center lg:gap-2">
        <span>
          {nombre} <Numero>{numero}</Numero>
        </span>
        {hoy && <span className="rounded-full bg-noche px-2 text-[13px] leading-[1.6] text-white">hoy</span>}
      </div>

      <div className="flex flex-col gap-2.5">
        {partidos.length === 0 && hitos.length === 0 && <p className="text-[14.5px] text-pizarra-450">Sin partidos con fecha</p>}
        {hitos.map((hito, i) => (
          <div key={i} className="flex flex-col gap-px rounded-control border border-linea bg-papel px-2.5 py-2 text-[15px]">
            <span className="flex items-baseline gap-[7px] font-semibold">
              <span className="self-center">
                <CuadritoDeEtapa etapa={hito.etapa} />
              </span>
              {hito.titulo}
            </span>
            <small className="text-[14px] text-pizarra-450">{hito.detalle}</small>
          </div>
        ))}
        {partidos.map((partido) => (
          <div key={partido.partidoId} className="flex flex-col gap-px text-[15px]">
            <span className="flex items-center gap-[7px] text-[14.5px] text-pizarra-700">
              <CuadritoDeEtapa etapa={partido.cuadro ? 'cuadros' : 'zonas'} />
              <Numero>{laHora(partido.fechaAcordada)}</Numero>
            </span>
            <span>
              {corto(partido.jugadorA)} – {corto(partido.jugadorB)}
            </span>
            <small className="text-[14px] text-pizarra-450">
              {partido.torneo} ·{' '}
              {/* Sin cortar: «zona B» dejaba la letra sola en el renglón de abajo. */}
              <span className="whitespace-nowrap">{partido.ronda ? nombreDeRonda(partido.ronda.ronda, partido.ronda.rondas) : `zona ${partido.grupo}`}</span>
            </small>
          </div>
        ))}
      </div>
    </div>
  );
}

// La tira de 7 días del panel «El circuito»: los partidos con fecha y lo que vence, cierra o empieza
// (decisión 193). En el celular, una fila por día.
export function EstaSemana({ panel, hitos }: { panel: PanelDelCircuito; hitos: Hito[] }) {
  const dias = sieteDias(panel.desde);
  return (
    <div className="flex flex-col gap-3.5">
      <div>
        <h2 className="font-display text-[26px] leading-tight font-semibold tracking-[-0.02em]">El circuito</h2>
        <p className="text-[15px] text-pizarra-450">
          <ConCifras>{`Del ${diaConSemana(dias[0])} al ${diaConSemana(dias[6])}: los partidos con fecha y lo que vence, cierra o empieza.`}</ConCifras>
        </p>
      </div>
      <div className="grid overflow-hidden rounded-tarjeta border border-linea lg:grid-cols-7">
        {dias.map((dia) => (
          <Dia
            key={dia}
            dia={dia}
            hoy={dia === panel.desde}
            hitos={hitos.filter((h) => h.fecha === dia)}
            partidos={panel.semana.filter((p) => diaEnArgentina.format(new Date(p.fechaAcordada)) === dia)}
          />
        ))}
      </div>
    </div>
  );
}
