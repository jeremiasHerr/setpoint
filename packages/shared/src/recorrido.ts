// El recorrido de un jugador en un torneo terminado (decisión 222): sus partidos, de la final hacia
// la zona, y hasta dónde llegó. Sale de lo que ya trae la página pública: las zonas y los cuadros.
import type { ClaveCuadro, CuadroEliminatorio, EstadoPartido, JugadorDelCuadro } from './schemas/cuadros';
import type { ZonaEnVivo } from './schemas/en-vivo';
import type { InstanciaDeLaFicha } from './schemas/ficha';

// Lo que necesita el marcador. Vale para los partidos de zona, de cuadro y del tablero.
export type PartidoConMarcador = {
  estado: EstadoPartido;
  sets: { gamesA: number; gamesB: number }[];
  jugadorA: { jugadorId: number } | null;
  jugadorB: { jugadorId: number } | null;
};

// El marcador de un partido desde el lado de uno de los dos: "6-3 6-4", "W.O." o "ab.".
export function marcadorDesde(partido: PartidoConMarcador, jugadorId: number) {
  if (partido.estado === 'walkover') return 'W.O.';
  // Ninguno se presentó: pierden los dos (decisión 135).
  if (partido.estado === 'doble_walkover') return 'W.O. doble';
  const esA = partido.jugadorA?.jugadorId === jugadorId;
  const sets = partido.sets.map((s) => (esA ? `${s.gamesA}-${s.gamesB}` : `${s.gamesB}-${s.gamesA}`)).join(' ');
  if (partido.estado === 'abandono') return sets ? `${sets} ab.` : 'ab.';
  return sets;
}

export type PartidoDelRecorrido = {
  id: number;
  donde: { tipo: 'zona'; grupo: string } | { tipo: 'cuadro'; cuadro: ClaveCuadro; ronda: number; rondas: number };
  rival: JugadorDelCuadro;
  gano: boolean;
  estado: 'jugada' | 'walkover' | 'abandono' | 'doble_walkover';
  marcador: string;
};

export type Recorrido = {
  partidos: PartidoDelRecorrido[];
  // El W.O. está en la lista pero no cuenta, porque no se jugó; el abandono sí (decisión 073).
  jugados: number;
  ganados: number;
  instancia: InstanciaDeLaFicha;
};

const CON_RESULTADO = ['jugada', 'walkover', 'abandono', 'doble_walkover'] as const;

type PartidoLeido = PartidoConMarcador & {
  id: number;
  ganadorId: number | null;
  jugadorA: JugadorDelCuadro | null;
  jugadorB: JugadorDelCuadro | null;
};

function delRecorrido(partido: PartidoLeido, donde: PartidoDelRecorrido['donde'], jugadorId: number): PartidoDelRecorrido[] {
  const { jugadorA, jugadorB } = partido;
  const estado = CON_RESULTADO.find((e) => e === partido.estado);
  if (!estado || !jugadorA || !jugadorB) return [];
  if (jugadorA.jugadorId !== jugadorId && jugadorB.jugadorId !== jugadorId) return [];
  return [
    {
      id: partido.id,
      donde,
      rival: jugadorA.jugadorId === jugadorId ? jugadorB : jugadorA,
      // El doble W.O. no lo ganó nadie.
      gano: estado !== 'doble_walkover' && partido.ganadorId === jugadorId,
      estado,
      marcador: marcadorDesde(partido, jugadorId),
    },
  ];
}

// null si no jugó el torneo: no está en ninguna zona ni en ningún cuadro. Quien tuvo bye no tiene
// partido de primera ronda (decisión 023): su primer partido de cuadro es el de la segunda.
export function recorridoDelJugador(jugadorId: number, zonas: ZonaEnVivo[], cuadros: CuadroEliminatorio[]): Recorrido | null {
  const esDe = (p: { jugadorA: JugadorDelCuadro | null; jugadorB: JugadorDelCuadro | null }) =>
    p.jugadorA?.jugadorId === jugadorId || p.jugadorB?.jugadorId === jugadorId;

  // Cada jugador está en un solo cuadro. Del último que le tocó sale hasta dónde llegó.
  const cuadro = cuadros.find((c) => c.partidos.some(esDe));
  const suyos = cuadro ? cuadro.partidos.filter(esDe).sort((a, b) => b.ronda - a.ronda) : [];
  const enZonas = zonas.filter((z) => z.filas.some((f) => f.jugadorId === jugadorId));
  if (!cuadro && enZonas.length === 0) return null;

  const partidos = [
    ...suyos.flatMap((p) =>
      delRecorrido(p, { tipo: 'cuadro', cuadro: cuadro!.cuadro, ronda: p.ronda, rondas: cuadro!.rondas }, jugadorId),
    ),
    ...enZonas.flatMap((z) => z.partidos.flatMap((p) => delRecorrido(p, { tipo: 'zona', grupo: z.grupo }, jugadorId))),
  ];
  const disputados = partidos.filter((p) => p.estado === 'jugada' || p.estado === 'abandono');

  const ultimo = suyos[0];
  const instancia: InstanciaDeLaFicha = ultimo
    ? {
        tipo: 'cuadro',
        cuadro: cuadro!.cuadro,
        ronda: ultimo.ronda,
        rondas: cuadro!.rondas,
        campeon: ultimo.ronda === cuadro!.rondas && ultimo.ganadorId === jugadorId,
        enJuego: !CON_RESULTADO.some((e) => e === ultimo.estado),
      }
    : { tipo: 'zona', enJuego: false };

  return { partidos, jugados: disputados.length, ganados: disputados.filter((p) => p.gano).length, instancia };
}
