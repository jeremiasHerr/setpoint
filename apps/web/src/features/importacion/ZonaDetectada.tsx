import type { PartidoSinResultado, ProblemaDeZona, TotalDeFila, ZonaDetectada as DatosDeZona } from '@setpoint/shared';
import { ConCifras, Numero } from '../../components/Numero';

// Una zona como la planilla que ya conoce la organización: fila = el jugador, columna = el rival, y a
// la derecha los totales. Las celdas y los totales muestran lo que dice la planilla; donde la auditoría
// encontró un problema, se marca y muestra "planilla → sistema". Lo que vale y se guarda es el sistema.
// Se marca como en la revisión del ranking (FilaImportacion): niebla y seminegrita, nunca en rojo
// (decisión 099).

const TOTALES: { total: TotalDeFila; rotulo: string; nombre: string; completo: string }[] = [
  { total: 'partidosGanados', rotulo: 'PG', nombre: 'los partidos ganados dicen', completo: 'Partidos ganados' },
  { total: 'difSets', rotulo: 'Dif SET', nombre: 'la Dif SET dice', completo: 'Diferencia de sets' },
  { total: 'difGames', rotulo: 'Dif game', nombre: 'la Dif game dice', completo: 'Diferencia de games' },
  { total: 'puesto', rotulo: 'Pto', nombre: 'la planilla lo pone', completo: 'Puesto' },
];

const MARCADA = 'bg-niebla font-semibold text-noche ring-1 ring-inset ring-noche';
const valor = (n: number | null) => (n === null ? '—' : String(n));
const antesYDespues = (planilla: string, sistema: string) => `${planilla} → ${sistema}`;
const minuscula = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1);
const sinPunto = (texto: string) => texto.replace(/\.$/, '');

// El nombre con el que se cuenta una zona: su letra o, si la planilla no la dice, su lugar.
const nombreDeLaZona = (zona: DatosDeZona, numero: number) => (zona.letra ? `Zona ${zona.letra}` : `Zona ${numero}`);

type Props = {
  zona: DatosDeZona;
  // Si la zona no dice su letra, se la nombra por su lugar en la planilla.
  numero: number;
  // Un id para llegar desde la pastilla de la zona.
  id: string;
  abierta: boolean;
  alAlternar: () => void;
  // Los partidos de esta zona que se crean sin resultado, con su motivo.
  sinResultado: PartidoSinResultado[];
  // En el celular, solo los jugadores con algo marcado.
  soloMarcado: boolean;
};

// Un jugador tiene algo marcado si su nombre, un total suyo o una celda de su fila o su columna tienen un problema.
function conProblema(zona: DatosDeZona, i: number) {
  return zona.problemas.some((p) => p.fila === i || p.columna === i);
}

export function ZonaDetectada({ zona, numero, id, abierta, alAlternar, sinResultado, soloMarcado }: Props) {
  // Los nombres, como están escritos en la planilla: cuál es el apellido lo adivina el modelo, y en las
  // planillas vienen en los dos órdenes.
  const apellidos = zona.jugadores.map((j) => j.enLaPlanilla);
  const celdas = new Map<string, ProblemaDeZona>();
  const totales = new Map<string, ProblemaDeZona>();
  const nombres = new Set<number>();
  for (const p of zona.problemas) {
    if (p.fila !== null && p.columna !== null && p.total === null) celdas.set(`${p.fila},${p.columna}`, p);
    else if (p.fila !== null && p.total !== null) totales.set(`${p.fila},${p.total}`, p);
    else if (p.fila !== null) nombres.add(p.fila);
  }
  const nombreDeZona = nombreDeLaZona(zona, numero);
  // Lo que se guarda distinto de lo que dice la planilla (totales, nombres): las celdas con problema son
  // partidos que quedan sin resultado, y van aparte.
  const paraQueSepas = zona.problemas.filter((p) => !(p.fila !== null && p.columna !== null && p.total === null)).map((p) => oracion(p, apellidos));
  const paraCargar = sinResultado.map(
    (p) => `${p.jugadores.join(' y ')}: ${minuscula(sinPunto(p.motivo))}. Queda sin resultado: cargalo desde Cargar resultado.`,
  );
  const mostrados = zona.jugadores.map((_, i) => i).filter((i) => !soloMarcado || conProblema(zona, i));

  // Lo que se ve en una celda o en un total: lo de la planilla, o "planilla → sistema" si hay problema.
  const deCelda = (i: number, c: number, vacia: string) => {
    const celda = zona.celdas[i]?.[c];
    const problema = celdas.get(`${i},${c}`);
    if (problema?.sistema) return antesYDespues(problema.planilla ?? 'vacía', problema.sistema);
    return celda?.texto || (problema ? 'vacía' : vacia);
  };
  const deTotal = (i: number, total: TotalDeFila) => {
    const problema = totales.get(`${i},${total}`);
    if (problema?.sistema) return antesYDespues(problema.planilla ?? '—', problema.sistema);
    return valor(zona.jugadores[i].planilla[total]);
  };

  return (
    <section id={id} className="flex scroll-mt-24 flex-col gap-2.5" aria-label={nombreDeZona}>
      <h4 className="text-[15px] font-semibold">
        <button
          type="button"
          aria-expanded={abierta}
          aria-controls={`${id}-contenido`}
          onClick={alAlternar}
          className="flex min-h-11 w-full items-center justify-between gap-3 rounded-control text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-noche"
        >
          <span>
            {nombreDeZona}{' '}
            <span className="font-normal text-pizarra-500">
              · {zona.estado === 'segura' ? 'entra sola' : 'para revisar'}
            </span>
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            className={`size-3.5 shrink-0 text-pizarra-500 ${abierta ? 'rotate-180' : ''}`}
          >
            <path d="M6 9l6 6 6-6" />
          </svg>
        </button>
      </h4>

      <div id={`${id}-contenido`} hidden={!abierta} className="flex flex-col gap-2.5">

        {/* Compu: la grilla de la planilla */}
        <div className="hidden overflow-x-auto rounded-tarjeta border border-linea bg-papel md:block">
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-linea bg-niebla text-[12.5px] font-medium text-noche">
                <th scope="col" className="px-3 py-2 text-left font-medium">
                  <span className="sr-only">Jugador</span>
                </th>
                {zona.jugadores.map((j, i) => (
                  <th key={i} scope="col" className="max-w-[130px] truncate px-2 py-2 text-left font-medium" title={j.enLaPlanilla}>
                    {apellidos[i]}
                  </th>
                ))}
                {TOTALES.map((t, k) => (
                  <th
                    key={t.total}
                    scope="col"
                    title={t.completo}
                    className={`px-2 py-2 text-right font-medium ${k === 0 ? 'border-l border-linea' : ''}`}
                  >
                    {t.rotulo}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {zona.jugadores.map((j, i) => (
                <tr key={i} className="border-b border-linea-suave last:border-b-0">
                  <th
                    scope="row"
                    className={`max-w-[130px] truncate px-3 py-2 text-left text-sm ${nombres.has(i) ? MARCADA : 'font-medium'}`}
                    title={j.enLaPlanilla}
                  >
                    {apellidos[i]}
                  </th>
                  {zona.jugadores.map((_, c) =>
                    zona.celdas[i]?.[c] ? (
                      <td key={c} className={`px-2 py-2 ${celdas.has(`${i},${c}`) ? MARCADA : 'text-pizarra-700'}`}>
                        <Numero>{deCelda(i, c, '')}</Numero>
                      </td>
                    ) : (
                      <td key={c} className="bg-niebla" aria-label="el mismo jugador" />
                    ),
                  )}
                  {TOTALES.map((t, k) => (
                    <td
                      key={t.total}
                      className={`px-2 py-2 text-right ${k === 0 ? 'border-l border-linea' : ''} ${totales.has(`${i},${t.total}`) ? MARCADA : 'text-pizarra-700'}`}
                    >
                      <Numero>{deTotal(i, t.total)}</Numero>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Celular: un bloque por jugador, sin scroll horizontal */}
        {soloMarcado && mostrados.length === 0 && <p className="text-[13px] text-pizarra-500 md:hidden">Ningún jugador de esta zona tiene algo marcado.</p>}
        <ul className="flex flex-col gap-2.5 md:hidden">
          {mostrados.map((i) => {
            const j = zona.jugadores[i];
            return (
            <li key={i} className="flex flex-col gap-1.5 rounded-tarjeta border border-linea bg-papel px-3.5 py-3">
              <div className="flex items-baseline justify-between gap-3">
                <span className={`min-w-0 break-words text-[15px] ${nombres.has(i) ? `${MARCADA} px-1` : 'font-semibold'}`}>
                  {j.enLaPlanilla}
                </span>
                <span className={`shrink-0 text-[13px] ${totales.has(`${i},puesto`) ? `${MARCADA} px-1` : 'text-pizarra-500'}`}>
                  puesto <Numero>{deTotal(i, 'puesto')}</Numero>
                </span>
              </div>
              <ul className="flex flex-col gap-0.5 text-[13px] text-pizarra-700">
                {zona.jugadores.map((_, c) =>
                  zona.celdas[i]?.[c] ? (
                    <li key={c} className={celdas.has(`${i},${c}`) ? `${MARCADA} px-1` : ''}>
                      vs {apellidos[c]} <Numero>{deCelda(i, c, 'sin jugar')}</Numero>
                    </li>
                  ) : null,
                )}
              </ul>
              <p className="flex flex-wrap gap-x-2.5 gap-y-1 text-[13px] text-pizarra-500">
                {TOTALES.filter((t) => t.total !== 'puesto').map((t) => (
                  <span key={t.total} className={totales.has(`${i},${t.total}`) ? `${MARCADA} px-1` : ''}>
                    {t.rotulo} <Numero>{deTotal(i, t.total)}</Numero>
                  </span>
                ))}
              </p>
            </li>
            );
          })}
        </ul>

        {paraQueSepas.length > 0 && <Bloque titulo="Para que sepas" lineas={paraQueSepas} />}
        {paraCargar.length > 0 && <Bloque titulo="Para cargar después" lineas={paraCargar} />}
      </div>
    </section>
  );
}

function Bloque({ titulo, lineas }: { titulo: string; lineas: string[] }) {
  return (
    <div className="flex flex-col gap-1">
      <h5 className="text-[13px] font-semibold text-pizarra-500">{titulo}</h5>
      <ul className="flex flex-col gap-1">
        {lineas.map((o, i) => (
          <li key={i} className="text-[13px] font-medium text-noche">
            <ConCifras>{o}</ConCifras>
          </li>
        ))}
      </ul>
    </div>
  );
}

// Una oración por problema, con el apellido del jugador. El detalle viene de la auditoría de la API.
function oracion(p: ProblemaDeZona, apellidos: string[]) {
  const fila = p.fila !== null ? apellidos[p.fila] : null;

  if (p.total !== null && fila && p.planilla !== null && p.sistema !== null) {
    const que = TOTALES.find((t) => t.total === p.total)!.nombre;
    const esPuesto = p.total === 'puesto';
    if (esPuesto) return `${fila}: la planilla lo pone ${p.planilla}.º y los desempates lo dejan ${p.sistema}.º. Se guarda ${p.sistema}.º.`;
    return `${fila}: ${que} ${p.planilla} y ${p.total === 'partidosGanados' ? 'dan' : 'da'} ${p.sistema}. Se guarda ${p.sistema}.`;
  }
  if (fila) return `${fila}: ${minuscula(sinPunto(p.detalle))}.`;
  return `${sinPunto(p.detalle)}.`;
}
