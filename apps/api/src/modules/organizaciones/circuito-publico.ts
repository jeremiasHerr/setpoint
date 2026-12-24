import type { JugadorDelCuadro } from '@setpoint/shared';
import { cuadrosTerminados, finalDelCuadro, type PartidoDelCierre } from '../competencia/cierre';
import { CON_RESULTADO } from '../competencia/en-vivo';

// La página pública del circuito (decisión 226). Lógica pura: recibe los partidos ya leídos.

export type PartidoDelCircuito = Omit<PartidoDelCierre, 'cuadro' | 'ronda'> & {
  // null en un partido de zona.
  cuadro: PartidoDelCierre['cuadro'] | null;
  ronda: number | null;
  fechaAcordada: Date | null;
  ganador: { id: number; nombre: string; apellido: string } | null;
};

const aJugador = (j: PartidoDelCircuito['ganador']): JugadorDelCuadro | null =>
  j && { jugadorId: j.id, nombre: j.nombre, apellido: j.apellido };

// Terminado desde que se jugaron las finales, sin esperar a que la organización lo cierre, como en la
// página en vivo (decisión 222).
export function seJugaronLasFinales(partidos: PartidoDelCircuito[]) {
  return cuadrosTerminados(partidos.filter((p) => p.cuadro !== null).map((p) => ({ ...p, cuadro: p.cuadro!, ronda: p.ronda! })));
}

// null si la final no tiene ganador, como una cancelada: no hay a quién nombrar.
export function campeones(partidos: PartidoDelCircuito[]) {
  const final = finalDelCuadro(partidos, 'CAMPEONATO');
  const campeon = aJugador(final?.ganador ?? null);
  if (!final || !campeon) return null;
  return {
    campeon,
    campeonDelConsuelo: aJugador(finalDelCuadro(partidos, 'COMPLEMENTARIA')?.ganador ?? null),
    jugadaEn: final.fechaAcordada,
  };
}

// Cuántos partidos van del momento en que está el torneo: los de las zonas o los de los cuadros.
export function avance(partidos: PartidoDelCircuito[], momento: 'zonas' | 'cuadros') {
  const suyos = partidos.filter((p) => (p.cuadro === null) === (momento === 'zonas'));
  return { jugados: suyos.filter((p) => CON_RESULTADO.includes(p.estado)).length, partidos: suyos.length };
}
