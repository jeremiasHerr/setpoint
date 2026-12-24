import { recorridoDelJugador, type CuadroEliminatorio, type EstadoPartido, type PartidoEnVivo, type ZonaEnVivo } from '@setpoint/shared';
import { describe, expect, it } from 'vitest';

// El recorrido de un jugador en un torneo terminado (decisión 222): una zona de 4 y dos cuadros. En el
// Campeonato, el 1 tiene bye y juega la final con el 2; en el consuelo, la final es entre el 3 y el 4.

const jugador = (jugadorId: number) => ({ jugadorId, nombre: 'Jugador', apellido: `${jugadorId}` });
const set = (gamesA: number, gamesB: number) => ({ gamesA, gamesB, esSuperTieBreak: false });

function deZona(id: number, a: number, b: number, ganadorId: number | null, estado: EstadoPartido = 'jugada'): PartidoEnVivo {
  return {
    id,
    grupo: 'A',
    cuadro: null,
    ronda: null,
    jugadorA: jugador(a),
    jugadorB: jugador(b),
    ganadorId,
    estado,
    fechaAcordada: null,
    plazoCumplido: false,
    sede: null,
    sets: estado === 'jugada' ? [set(6, 3), set(6, 4)] : [],
  };
}

const fila = (jugadorId: number) => ({ jugadorId }) as ZonaEnVivo['filas'][number];

const zonas: ZonaEnVivo[] = [
  {
    grupo: 'A',
    filas: [1, 2, 3, 4, 5].map(fila),
    partidos: [
      deZona(1, 1, 2, 1),
      deZona(2, 3, 1, 1, 'walkover'),
      deZona(3, 4, 1, 1, 'abandono'),
      deZona(4, 3, 4, null, 'doble_walkover'),
      deZona(5, 2, 3, 2),
    ],
  },
];

const deCuadro = (id: number, ronda: number, a: number, b: number, ganadorId: number) => ({
  id,
  ronda,
  ordenEnRonda: 1,
  jugadorA: jugador(a),
  jugadorB: jugador(b),
  ganadorId,
  estado: 'jugada' as const,
  fechaLimite: null,
  fechaAcordada: null,
  plazoCumplido: false,
  sede: null,
  sets: [set(3, 6), set(6, 7)],
});

const cuadros: CuadroEliminatorio[] = [
  // El 2 juega la semi con el 6; el 1 pasa directo por el bye.
  { cuadro: 'campeonato', rondas: 2, partidos: [deCuadro(10, 1, 2, 6, 2), deCuadro(11, 2, 1, 2, 2)] },
  { cuadro: 'complementaria', rondas: 1, partidos: [deCuadro(20, 1, 3, 4, 4)] },
];

const de = (jugadorId: number) => recorridoDelJugador(jugadorId, zonas, cuadros)!;

describe('recorridoDelJugador', () => {
  it('trae los partidos de la final hacia la zona, con el marcador desde su lado', () => {
    const campeon = de(2);
    expect(campeon.partidos.map((p) => p.id)).toEqual([11, 10, 1, 5]);
    expect(campeon.partidos[0]).toMatchObject({ gano: true, marcador: '6-3 7-6', rival: { jugadorId: 1 } });
    expect(campeon.partidos[2]).toMatchObject({ gano: false, marcador: '3-6 4-6', donde: { tipo: 'zona', grupo: 'A' } });
    expect(campeon).toMatchObject({ jugados: 4, ganados: 3 });
    expect(campeon.instancia).toEqual({ tipo: 'cuadro', cuadro: 'campeonato', ronda: 2, rondas: 2, campeon: true, enJuego: false });
  });

  it('quien tuvo bye no tiene partido de primera ronda', () => {
    expect(de(1).partidos.filter((p) => p.donde.tipo === 'cuadro').map((p) => p.id)).toEqual([11]);
    expect(de(1).instancia).toMatchObject({ ronda: 2, campeon: false });
  });

  it('el eliminado en el cuadro llega hasta la ronda en la que perdió', () => {
    const eliminado = de(6);
    expect(eliminado.instancia).toMatchObject({ tipo: 'cuadro', ronda: 1, rondas: 2, campeon: false });
    expect(eliminado).toMatchObject({ jugados: 1, ganados: 0 });
  });

  it('el cuadro consuelo se dice aparte', () => {
    expect(de(4).instancia).toMatchObject({ tipo: 'cuadro', cuadro: 'complementaria', campeon: true });
  });

  it('el W.O. aparece en la lista y no cuenta; el abandono sí', () => {
    // El 1: la final, el ganado en la zona, el W.O. y el abandono.
    expect(de(1).partidos.map((p) => p.estado)).toEqual(['jugada', 'jugada', 'walkover', 'abandono']);
    expect(de(1)).toMatchObject({ jugados: 3, ganados: 2 });
    expect(de(1).partidos[2]).toMatchObject({ marcador: 'W.O.', gano: true });
    expect(de(1).partidos[3]).toMatchObject({ marcador: 'ab.', gano: true });
  });

  it('el doble W.O. no lo ganó nadie', () => {
    for (const id of [3, 4]) {
      expect(de(id).partidos.find((p) => p.id === 4)).toMatchObject({ gano: false, marcador: 'W.O. doble' });
    }
  });

  it('quien no pasó de la zona se queda ahí', () => {
    expect(de(5)).toEqual({ partidos: [], jugados: 0, ganados: 0, instancia: { tipo: 'zona', enJuego: false } });
  });

  it('quien no jugó el torneo no tiene recorrido', () => {
    expect(recorridoDelJugador(99, zonas, cuadros)).toBeNull();
  });
});
