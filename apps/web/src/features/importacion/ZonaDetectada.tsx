import type { ProblemaDeZona, TotalDeFila, ZonaDetectada as DatosDeZona } from '@setpoint/shared';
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
// "planilla → sistema"; si el sistema da lo mismo (un abandono contado de dos formas), solo el valor.
const antesYDespues = (planilla: string, sistema: string) => (planilla === sistema ? sistema : `${planilla} → ${sistema}`);
const minuscula = (texto: string) => texto.charAt(0).toLowerCase() + texto.slice(1);
const sinPunto = (texto: string) => texto.replace(/\.$/, '');

type Props = {
  zona: DatosDeZona;
  // Si la zona no dice su letra, se la nombra por su lugar en la planilla.
  numero: number;
};

export function ZonaDetectada({ zona, numero }: Props) {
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
  const nombreDeZona = zona.letra ? `Zona ${zona.letra}` : `Zona ${numero}`;
  const oraciones = zona.problemas.map((p) => oracion(p, apellidos));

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
    <section className="flex flex-col gap-2.5" aria-label={nombreDeZona}>
      <h4 className="text-[15px] font-semibold">
        {nombreDeZona}{' '}
        <span className="font-normal text-pizarra-500">· {zona.estado === 'segura' ? 'entra sola' : 'para revisar'}</span>
      </h4>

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
      <ul className="flex flex-col gap-2.5 md:hidden">
        {zona.jugadores.map((j, i) => (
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
        ))}
      </ul>

      {oraciones.length > 0 && (
        <ul className="flex flex-col gap-1">
          {oraciones.map((o, i) => (
            <li key={i} className="text-[13px] font-medium text-noche">
              <ConCifras>{o}</ConCifras>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// Una oración por problema, con el apellido del jugador. El detalle viene de la auditoría de la API.
function oracion(p: ProblemaDeZona, apellidos: string[]) {
  const fila = p.fila !== null ? apellidos[p.fila] : null;
  const rival = p.columna !== null ? apellidos[p.columna] : null;

  if (p.total !== null && fila && p.planilla !== null && p.sistema !== null) {
    const que = TOTALES.find((t) => t.total === p.total)!.nombre;
    const esPuesto = p.total === 'puesto';
    const ordinal = (v: string) => (esPuesto ? `${v}.º` : v);
    if (p.esperado !== null) {
      return `${fila}: ${que} ${ordinal(p.planilla)}; contando el abandono como en el resto de la fila daría ${ordinal(p.esperado)}. Se guarda ${ordinal(p.sistema)}, con el abandono como un W.O. (6-0 6-0).`;
    }
    if (esPuesto) return `${fila}: la planilla lo pone ${p.planilla}.º y los desempates lo dejan ${p.sistema}.º. Se guarda ${p.sistema}.º.`;
    return `${fila}: ${que} ${p.planilla} y ${p.total === 'partidosGanados' ? 'dan' : 'da'} ${p.sistema}. Se guarda ${p.sistema}.`;
  }
  if (fila && rival) {
    const celda = p.planilla ? ` En la planilla dice ${p.planilla}.` : '';
    return `${fila} contra ${rival}: ${minuscula(sinPunto(p.detalle))}.${celda}`;
  }
  if (fila) return `${fila}: ${minuscula(sinPunto(p.detalle))}.`;
  return `${sinPunto(p.detalle)}.`;
}
