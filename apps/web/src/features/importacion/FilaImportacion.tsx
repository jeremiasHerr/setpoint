import { seParecenLosNombres, type AccionImportacion, type DecisionImportacion, type FilaPropuesta, type JugadorPadron } from '@setpoint/shared';
import { Numero } from '../../components/Numero';
import { Selector } from '../../components/Selector';
import { casillerosComoTexto } from './decisiones';
import { OpcionDeJugador } from './OpcionDeJugador';

// Mismas columnas que el encabezado de la tabla en ImportarPadronPage. En el celular, dos: la fila
// con su jugador abajo, y qué pasa; los casilleros no entran y se ven al abrir la fila en la compu.
export const COLUMNAS = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 md:grid-cols-[200px_220px_minmax(0,1fr)_170px]';
// Lo que en el celular no tiene columna.
export const SOLO_COMPU = 'hidden md:block';

type Props = {
  // La hoja del lote a la que pertenece la fila (decisión 012).
  hoja: number;
  // En "Para revisar" se mezclan las filas de todas las hojas: la etiqueta dice de qué categoría es.
  categoria?: string;
  fila: FilaPropuesta;
  // La hoja viene de un Excel o un CSV: la fila real está a la vista y se suma al rótulo.
  conFilaVisible: boolean;
  decision: DecisionImportacion;
  problemas?: string[];
  padron: JugadorPadron[];
  expandida: boolean;
  // Ya importada sin preguntar (decisión 118): se muestra para mirar, sin decisión que tomar.
  importada?: boolean;
  alCambiar: (decision: DecisionImportacion) => void;
  alExpandir: () => void;
};

const QUE_PASA: Record<AccionImportacion, string> = {
  vincular: 'Cargar puntos',
  crear: 'Dar de alta',
  excluir: 'No se importa',
};

function nombreDe(j: { nombre: string; apellido: string }) {
  return `${j.nombre} ${j.apellido}`;
}

export function FilaImportacion({
  hoja,
  categoria,
  fila,
  conFilaVisible,
  decision,
  problemas,
  padron,
  expandida,
  importada = false,
  alCambiar,
  alExpandir,
}: Props) {
  const vinculado = decision.accion === 'vincular' ? padron.find((j) => j.id === decision.jugadorId) : undefined;
  const sugerido = fila.coincideCon !== null ? padron.find((j) => j.id === fila.coincideCon) : undefined;
  const marcada = !importada && fila.revisar !== null;

  const resumen = (
    <div className={COLUMNAS}>
      <div className="flex min-w-0 flex-col">
        <span className="truncate text-sm text-pizarra-700">{fila.enLaPlanilla || nombreDe(fila)}</span>
        <span className="text-[13px] text-pizarra-500">
          {categoria ? `${categoria.toLowerCase()} · ` : ''}
          <Numero>{fila.posicion}</Numero>.º
          {conFilaVisible ? (
            <>
              {' · fila '}
              <Numero>{fila.fila}</Numero> del Excel
            </>
          ) : (
            ' de la planilla'
          )}
        </span>
        <div className="mt-1 md:hidden">
          <JugadorDestino decision={decision} fila={fila} vinculado={vinculado} marcada={marcada} />
        </div>
      </div>
      <div className={`min-w-0 ${SOLO_COMPU}`}>
        <JugadorDestino decision={decision} fila={fila} vinculado={vinculado} marcada={marcada} />
      </div>
      <Numero className={`text-[13px] text-pizarra-500 ${SOLO_COMPU}`}>{casillerosComoTexto(fila)}</Numero>
      <div className="flex justify-end">
        {importada ? (
          <span className="text-sm text-pizarra-500">Importado</span>
        ) : (
          <button
            type="button"
            onClick={alExpandir}
            aria-expanded={expandida}
            className={`text-sm hover:underline ${
              marcada ? 'font-semibold text-noche' : decision.accion === 'crear' ? 'font-medium' : 'text-pizarra-500'
            }`}
          >
            {marcada && expandida ? 'Elegí qué hacer' : QUE_PASA[decision.accion]}
          </button>
        )}
      </div>
    </div>
  );

  if (!expandida || importada) {
    return <li className="flex min-h-14 flex-col justify-center border-b border-linea-suave px-[18px] py-2.5">{resumen}</li>;
  }

  // Si la fila va a revisión por parecerse a alguien del padrón (decisión 186), se lo ofrece con un clic.
  const parecidos = !sugerido && fila.revisar ? padron.filter((j) => j.activo && seParecenLosNombres(j, nombreDe(fila))) : [];
  const otros = padron.filter((j) => j.activo && j.id !== fila.coincideCon);
  const otroElegido = decision.accion === 'vincular' && decision.jugadorId !== fila.coincideCon ? decision.jugadorId : undefined;

  return (
    <li
      className={`flex flex-col gap-[13px] border-b border-linea-suave px-[18px] py-4 ${marcada ? 'bg-niebla' : 'bg-papel'}`}
    >
      {resumen}

      <p className="text-[13px] text-pizarra-500 md:hidden">
        Casilleros: <Numero>{casillerosComoTexto(fila)}</Numero>
      </p>

      {problemas && (
        <ul className="flex flex-col gap-1">
          {problemas.map((p) => (
            <li key={p} className="text-[13px] font-medium text-noche">
              {p}
            </li>
          ))}
        </ul>
      )}
      {!problemas && sugerido && fila.confianza !== 'alta' && (
        <p className="text-[13px] font-medium text-noche">
          En la planilla dice “{fila.enLaPlanilla}”. Puede ser {nombreDe(sugerido)}, pero el nombre no es exacto.
        </p>
      )}
      {!problemas && !sugerido && fila.revisar && (
        <p className="text-[13px] font-medium text-noche">
          {fila.revisar}. Si es la misma persona, vinculalo; si no, dalo de alta.
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        {sugerido && (
          <OpcionDeJugador
            elegida={decision.accion === 'vincular' && decision.jugadorId === sugerido.id}
            onClick={() => alCambiar({ hoja, fila: fila.fila, accion: 'vincular', jugadorId: sugerido.id })}
            titulo={nombreDe(sugerido)}
            detalle={descripcion(sugerido)}
          />
        )}
        {parecidos.map((j) => (
          <OpcionDeJugador
            key={j.id}
            elegida={decision.accion === 'vincular' && decision.jugadorId === j.id}
            onClick={() => alCambiar({ hoja, fila: fila.fila, accion: 'vincular', jugadorId: j.id })}
            titulo={nombreDe(j)}
            detalle={descripcion(j)}
          />
        ))}
        <OpcionDeJugador
          elegida={decision.accion === 'crear'}
          onClick={() => alCambiar({ hoja, fila: fila.fila, accion: 'crear' })}
          titulo={sugerido || parecidos.length > 0 ? 'Es otro, darlo de alta' : 'Darlo de alta'}
          detalle={`como ${nombreDe(fila)}`}
        />
        <OpcionDeJugador
          elegida={decision.accion === 'excluir'}
          onClick={() => alCambiar({ hoja, fila: fila.fila, accion: 'excluir' })}
          titulo="No importarlo"
          detalle="la fila queda afuera"
        />
      </div>

      {otros.length > 0 && (
        <Selector
          id={`importacion-otro-${hoja}-${fila.fila}`}
          rotulo="O vinculalo con otro jugador del padrón"
          className="max-w-[360px]"
          value={otroElegido ?? ''}
          onChange={(e) => {
            const jugadorId = Number(e.target.value);
            if (jugadorId) alCambiar({ hoja, fila: fila.fila, accion: 'vincular', jugadorId });
          }}
        >
          <option value="">Elegí un jugador</option>
          {otros.map((j) => (
            <option key={j.id} value={j.id}>
              {j.apellido}, {j.nombre}
              {j.categoria ? ` · ${j.categoria}` : ''}
            </option>
          ))}
        </Selector>
      )}
    </li>
  );
}

function JugadorDestino({
  decision,
  fila,
  vinculado,
  marcada,
}: {
  decision: DecisionImportacion;
  fila: FilaPropuesta;
  vinculado?: JugadorPadron;
  marcada: boolean;
}) {
  if (decision.accion === 'excluir') return <span className="text-[15px] text-pizarra-450">—</span>;
  if (decision.accion === 'crear') {
    return (
      <div className="flex min-w-0 items-center gap-[9px]">
        <span className="size-[7px] shrink-0 rounded-full bg-lona-texto" aria-hidden="true" />
        <span className="truncate text-[15px] font-medium">{nombreDe(fila)}</span>
      </div>
    );
  }
  return (
    <span className={`truncate text-[15px] ${marcada ? 'font-semibold text-noche' : 'font-medium'}`}>
      {vinculado ? nombreDe(vinculado) : 'Jugador del padrón'}
    </span>
  );
}

// "Tercera · 24 partidos · desde 2023", para distinguir a dos jugadores parecidos.
function descripcion(j: JugadorPadron) {
  return [j.categoria ?? 'sin categoría', `${j.partidos} partidos`, `desde ${new Date(j.creadoEn).getFullYear()}`].join(' · ');
}
