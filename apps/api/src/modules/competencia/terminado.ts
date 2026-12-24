// El torneo terminado en la página pública (decisión 222): qué ranking se muestra y con qué flechas.
// Lógica pura: recibe los jugadores y los movimientos ya leídos. No toca la base.
import type { CasoDelRanking, RankingDelTorneoTerminado } from '@setpoint/shared';
import { tablaDeCategoria, type JugadorDeRanking, type MovimientoDeRanking } from '../ranking/ranking';
import { rankingConElCierre } from './cierre';

export type TorneoDelRanking = {
  id: number;
  etapaId: number | null;
  cerrado: boolean;
  // null en los cerrados antes de que existiera la columna: cuentan como los más viejos.
  cerradoEn: Date | null;
};

export type DatosDelRanking = {
  usaRanking: boolean;
  categoriaSuelta: boolean;
  torneo: TorneoDelRanking;
  // Los que hoy están en la categoría.
  jugadores: JugadorDeRanking[];
  // Los de la categoría, con el torneo que los dejó.
  movimientos: (MovimientoDeRanking & { torneoId: number | null })[];
  // Los demás torneos cerrados de la categoría que dan puntos.
  otrosCerrados: { cerradoEn: Date | null }[];
};

export function rankingDelTorneo(datos: DatosDelRanking): RankingDelTorneoTerminado | null {
  const { torneo } = datos;
  if (!datos.usaRanking || datos.categoriaSuelta) return null;

  const ids = new Set(datos.jugadores.map((j) => j.id));
  const movimientos = datos.movimientos.filter((m) => ids.has(m.jugadorId));
  const antes = movimientos.filter((m) => m.torneoId !== torneo.id);
  const delTorneo = movimientos.filter((m) => m.torneoId === torneo.id);

  // Una flecha al lado de un ranking que ya cambió por otro torneo le atribuiría el cambio a este.
  const cuando = (fecha: Date | null) => fecha?.getTime() ?? 0;
  const huboOtrosDespues = datos.otrosCerrados.some((o) => cuando(o.cerradoEn) > cuando(torneo.cerradoEn));
  // Se mira sobre todos los movimientos: que hoy no quede nadie en la categoría no cambia el caso.
  const dejoPuntos = datos.movimientos.some((m) => m.torneoId === torneo.id);

  const caso: CasoDelRanking =
    torneo.etapaId === null
      ? 'no_suma'
      : !torneo.cerrado
        ? 'sin_cerrar'
        : huboOtrosDespues || !dejoPuntos
          ? 'de_hoy'
          : 'con_cambios';
  const cambios = caso === 'con_cambios' ? rankingConElCierre(datos.jugadores, antes, delTorneo, torneo.etapaId!) : null;

  return {
    caso,
    huboOtrosDespues: caso === 'de_hoy' && huboOtrosDespues,
    filas: tablaDeCategoria(datos.jugadores, movimientos).map(({ jugadorId, nombre, apellido, puesto, puntos }) => ({
      jugadorId,
      nombre,
      apellido,
      puesto,
      puntos,
      puestoAntes: cambios?.delJugador(jugadorId).puestoAntes ?? null,
    })),
  };
}
