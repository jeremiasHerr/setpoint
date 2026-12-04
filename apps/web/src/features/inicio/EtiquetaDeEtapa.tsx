import { ETAPAS, type ClaveEtapa } from './etapas';

// El círculo se llena con la etapa (índice / 5), para que no dependa solo del color. El de "a medio
// armar" es punteado: todavía no empezó (decisión 193).
function CirculoDeEtapa({ indice }: { indice: number }) {
  const fraccion = indice / 5;
  let relleno = null;
  if (fraccion >= 1) {
    relleno = <circle cx="6" cy="6" r="4" fill="currentColor" />;
  } else if (fraccion > 0) {
    const angulo = fraccion * 2 * Math.PI;
    const x = (6 + 4 * Math.sin(angulo)).toFixed(2);
    const y = (6 - 4 * Math.cos(angulo)).toFixed(2);
    relleno = <path d={`M6 6V2A4 4 0 ${fraccion > 0.5 ? 1 : 0} 1 ${x} ${y}Z`} fill="currentColor" />;
  }
  return (
    <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className="shrink-0">
      <circle cx="6" cy="6" r="5.2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeDasharray={indice === 0 ? '2 1.6' : undefined} />
      {relleno}
    </svg>
  );
}

// La etiqueta del color de la etapa de un torneo: la que se lee antes que su lugar en la línea.
export function EtiquetaDeEtapa({ etapa }: { etapa: ClaveEtapa }) {
  const { texto, indice, etiqueta } = ETAPAS[etapa];
  return (
    <span className={`inline-flex h-6 items-center gap-1.5 rounded-full pr-2.5 pl-[7px] text-[12.5px] leading-none font-semibold whitespace-nowrap ${etiqueta}`}>
      <CirculoDeEtapa indice={indice} />
      {texto}
    </span>
  );
}

// El cuadradito del color de una etapa: la leyenda de la cabecera de la línea y de los hitos de la semana.
export function CuadritoDeEtapa({ etapa }: { etapa: ClaveEtapa }) {
  return <span aria-hidden="true" className={`inline-block size-2.5 shrink-0 rounded-[3px] ${ETAPAS[etapa].cuadrito}`} />;
}
