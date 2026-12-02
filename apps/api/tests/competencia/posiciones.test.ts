import { describe, expect, it } from 'vitest';
import {
  mejoresEnVivo,
  simularZona,
  zonasConPosiciones,
  type InscriptoEnZona,
  type PartidoEnZona,
} from '../../src/modules/competencia/posiciones';
import { agruparZonas, mejoresDelPuestoSiguiente, siembrasDeLosCuadros } from '../../src/modules/competencia/cuadros';

// Los inscriptos de una zona, en orden de siembra a partir de la que se indica.
function inscriptos(grupo: string, desde: number, ...ids: number[]): InscriptoEnZona[] {
  return ids.map((jugadorId, i) => ({ jugadorId, grupo, posicionSiembra: desde + i, nombre: `Nombre ${jugadorId}`, apellido: `Apellido ${jugadorId}` }));
}

// Partido de zona ganado 6-0 6-0 por el primero.
function ganado(grupo: string, ganadorId: number, perdedorId: number): PartidoEnZona {
  const set = { gamesA: 6, gamesB: 0, esSuperTieBreak: false };
  return { grupo, jugadorAId: ganadorId, jugadorBId: perdedorId, ganadorId, estado: 'JUGADA', sets: [set, set] };
}

const POLENTA = { clasificanPorGrupo: 2, tieneComplementaria: true, completarCampeonato: false };

describe('zonasConPosiciones', () => {
  it('arma una tabla por zona, de la A en adelante, con el nombre de cada jugador', () => {
    const zonas = zonasConPosiciones(
      [...inscriptos('B', 2, 21, 22, 23), ...inscriptos('A', 1, 11, 12, 13)],
      [ganado('A', 13, 11), ganado('B', 22, 21)],
      POLENTA,
    );

    expect(zonas.map((z) => z.grupo)).toEqual(['A', 'B']);
    // Quien perdió queda debajo de quien todavía no jugó: tiene peor diferencia de sets.
    expect(zonas[0].filas.map((f) => f.jugadorId)).toEqual([13, 12, 11]);
    expect(zonas[1].filas.map((f) => f.jugadorId)).toEqual([22, 23, 21]);
    expect(zonas[0].filas[0]).toMatchObject({ posicion: 1, nombre: 'Nombre 13', apellido: 'Apellido 13', partidosGanados: 1 });
  });

  it('marca la línea de corte: los primeros a Campeonato y el resto a la Complementaria', () => {
    const [zona] = zonasConPosiciones(inscriptos('A', 1, 1, 2, 3, 4), [], POLENTA);

    expect(zona.filas.map((f) => f.destino)).toEqual(['campeonato', 'campeonato', 'complementaria', 'complementaria']);
  });

  it('sin cuadro consuelo, los que no clasifican no tienen destino', () => {
    const [zona] = zonasConPosiciones(inscriptos('A', 1, 1, 2, 3, 4), [], { clasificanPorGrupo: 2, tieneComplementaria: false, completarCampeonato: false });

    expect(zona.filas.map((f) => f.destino)).toEqual(['campeonato', 'campeonato', null, null]);
  });

  it('en una zona de 3, el tercero va a la Complementaria', () => {
    const [zona] = zonasConPosiciones(inscriptos('A', 1, 1, 2, 3), [], POLENTA);

    expect(zona.filas.map((f) => f.destino)).toEqual(['campeonato', 'campeonato', 'complementaria']);
  });

  it('devuelve el criterio de desempate con el nombre compartido', () => {
    const [zona] = zonasConPosiciones(inscriptos('A', 1, 1, 2, 3, 4), [ganado('A', 2, 3)], POLENTA);

    expect(zona.filas.map((f) => f.jugadorId)).toEqual([2, 1, 4, 3]);
    expect(zona.filas.map((f) => f.desempateConElSiguiente)).toEqual(['partidos_ganados', 'ranking', 'diferencia_sets', null]);
  });
});

describe('simularZona', () => {
  const todos = [...inscriptos('A', 1, 1, 2, 3, 4), ...inscriptos('B', 5, 5, 6, 7, 8)];
  const sinJugar = (grupo: string, jugadorAId: number, jugadorBId: number): PartidoEnZona => ({
    grupo,
    jugadorAId,
    jugadorBId,
    ganadorId: null,
    estado: 'PENDIENTE_COORDINACION',
    sets: [],
  });
  // La zona A con dos partidos jugados y uno por jugar, y uno de la B que no tiene que mezclarse.
  const partidos = [ganado('A', 1, 2), ganado('A', 3, 4), sinJugar('A', 4, 1), ganado('B', 8, 5)];

  it('devuelve solo la zona del partido, con su resultado nuevo', () => {
    const zona = simularZona(todos, partidos, POLENTA, ganado('A', 4, 1));

    expect(zona.grupo).toBe('A');
    // El 4 le gana al 1: los dos quedan con un partido ganado, y el 3 y el 4 pasan adelante por sets.
    expect(zona.filas.map((f) => f.jugadorId)).toEqual([3, 4, 1, 2]);
    expect(zona.filas.find((f) => f.jugadorId === 4)).toMatchObject({ partidosGanados: 1, destino: 'campeonato' });
    expect(zona.filas.find((f) => f.jugadorId === 1)).toMatchObject({ partidosJugados: 2, destino: 'complementaria' });
  });

  it('corrige un resultado ya cargado en lugar de sumarlo', () => {
    // El 1 le había ganado al 2. Corregido, gana el 2, con los jugadores en el mismo orden.
    const set = { gamesA: 0, gamesB: 6, esSuperTieBreak: false };
    const corregido: PartidoEnZona = { ...ganado('A', 1, 2), ganadorId: 2, sets: [set, set] };
    const dos = simularZona(todos, partidos, POLENTA, corregido).filas.find((f) => f.jugadorId === 2);

    expect(dos).toMatchObject({ partidosJugados: 1, partidosGanados: 1, setsGanados: 2 });
  });

  it('cuenta un W.O. como 6-0 6-0 para el ganador', () => {
    const walkover: PartidoEnZona = { ...sinJugar('A', 4, 1), ganadorId: 4, estado: 'WALKOVER' };
    const cuatro = simularZona(todos, partidos, POLENTA, walkover).filas.find((f) => f.jugadorId === 4);

    expect(cuatro).toMatchObject({ partidosGanados: 1, setsGanados: 2, gamesGanados: 12 });
  });

  it('dice cuántos partidos de la zona siguen sin resultado', () => {
    expect(simularZona(todos, partidos, POLENTA, ganado('A', 4, 1)).partidosSinResultado).toBe(0);
    expect(simularZona(todos, [...partidos, sinJugar('A', 2, 3)], POLENTA, ganado('A', 4, 1)).partidosSinResultado).toBe(1);
  });

  it('no guarda nada: la lista de partidos queda como estaba', () => {
    simularZona(todos, partidos, POLENTA, ganado('A', 4, 1));
    expect(partidos[2].estado).toBe('PENDIENTE_COORDINACION');
  });
});

describe('los mejores del puesto siguiente, en vivo (decisión 164)', () => {
  const COMPLETA = { clasificanPorGrupo: 2, tieneComplementaria: true, completarCampeonato: true };
  const LETRAS = 'ABCDEFG';

  // Un partido ganado 6-x 6-x: cuanto mayor es x, menos games de diferencia.
  function ganadoPor(grupo: string, ganadorId: number, perdedorId: number, x = 0): PartidoEnZona {
    const set = { gamesA: 6, gamesB: x, esSuperTieBreak: false };
    return { grupo, jugadorAId: ganadorId, jugadorBId: perdedorId, ganadorId, estado: 'JUGADA', sets: [set, set] };
  }

  // 7 zonas de 4. El jugador z·10 + p es el p-ésimo de la zona z. Una zona jugada entera termina en el
  // orden de los ids; el tercero le gana al cuarto 6-0 6-0 en A y B y 6-4 6-4 en las demás.
  const todas = LETRAS.split('').flatMap((letra, z) => inscriptos(letra, z * 4 + 1, ...[1, 2, 3, 4].map((p) => (z + 1) * 10 + p)));
  const zonaJugada = (z: number) => {
    const g = LETRAS[z];
    const id = (p: number) => (z + 1) * 10 + p;
    return [
      ganadoPor(g, id(1), id(2)),
      ganadoPor(g, id(1), id(3)),
      ganadoPor(g, id(1), id(4)),
      ganadoPor(g, id(2), id(3)),
      ganadoPor(g, id(2), id(4)),
      ganadoPor(g, id(3), id(4), z < 2 ? 0 : 4),
    ];
  };

  it('con las zonas a medio jugar, los 2 mejores terceros hasta ahora van a Campeonato', () => {
    // Solo A y B terminaron: sus terceros tienen una victoria y los de las otras zonas, ninguna.
    const zonas = zonasConPosiciones(todas, [...zonaJugada(0), ...zonaJugada(1)], COMPLETA);
    const terceros = zonas.map((z) => z.filas[2]);

    expect(terceros.filter((f) => f.porMejorTercero).map((f) => f.jugadorId)).toEqual([13, 23]);
    expect(terceros.filter((f) => f.porMejorTercero).every((f) => f.destino === 'campeonato')).toBe(true);
    expect(terceros.filter((f) => !f.porMejorTercero).every((f) => f.destino === 'complementaria')).toBe(true);
    // Los cuartos y los de arriba siguen como siempre.
    expect(zonas.flatMap((z) => z.filas).filter((f) => f.porMejorTercero)).toHaveLength(2);
    expect(zonas[0].filas.map((f) => f.destino)).toEqual(['campeonato', 'campeonato', 'campeonato', 'complementaria']);
  });

  it('apagado, nadie entra por ser mejor tercero', () => {
    const zonas = zonasConPosiciones(todas, zonaJugada(0), { ...COMPLETA, completarCampeonato: false });

    expect(zonas.flatMap((z) => z.filas).some((f) => f.porMejorTercero)).toBe(false);
    expect(zonas[0].filas[2].destino).toBe('complementaria');
  });

  it('con todas las zonas terminadas, los marcados son los que siembrasDeLosCuadros mete en el Campeonato', () => {
    const partidos = LETRAS.split('').flatMap((_, z) => zonaJugada(z));
    const marcados = zonasConPosiciones(todas, partidos, COMPLETA)
      .flatMap((z) => z.filas)
      .filter((f) => f.porMejorTercero)
      .map((f) => f.jugadorId)
      .sort();
    const delCampeonato = siembrasDeLosCuadros(todas, partidos, COMPLETA).campeonato.filter((c) => c.posicionEnZona === 3);

    expect(delCampeonato).toHaveLength(2);
    expect(marcados).toEqual(delCampeonato.map((c) => c.jugadorId).sort());
  });

  it('la tabla de los mejores terceros viene ordenada y marca a los que entran', () => {
    const partidos = LETRAS.split('').flatMap((_, z) => zonaJugada(z));
    const mejores = mejoresEnVivo(todas, partidos, COMPLETA)!;

    expect(mejores).toMatchObject({ puesto: 3, entran: 2, conDescarte: false });
    expect(mejores.filas).toHaveLength(7);
    expect(mejores.filas.map((f) => f.posicion)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(mejores.filas.slice(0, 2).map((f) => f.jugadorId)).toEqual([13, 23]);
    expect(mejores.filas.map((f) => f.porMejorTercero)).toEqual([true, true, false, false, false, false, false]);
    expect(mejores.filas.map((f) => f.destino).slice(1, 4)).toEqual(['campeonato', 'complementaria', 'complementaria']);
  });

  it('con zonas de 3 y de 4 avisa que se descartó el partido contra el último', () => {
    // 4 zonas de 4 y 3 de 3: 8 + 6 = 14 clasificados, entran 2 de los 7 terceros.
    const zonas = LETRAS.split('').flatMap((letra, z) =>
      inscriptos(letra, z * 4 + 1, ...[1, 2, 3, 4].slice(0, z < 4 ? 4 : 3).map((p) => (z + 1) * 10 + p)),
    );
    // Una zona de 4 y una de 3 con un partido, el resto sin jugar: se comparan las dos.
    const mejores = mejoresEnVivo(zonas, [ganadoPor('A', 11, 12), ganadoPor('G', 71, 72)], COMPLETA)!;

    expect(mejores.conDescarte).toBe(true);
    expect(mejores.filas).toHaveLength(2);
  });

  it('sin resultados en ninguna zona, la tabla existe pero está vacía', () => {
    const mejores = mejoresEnVivo(todas, [], COMPLETA)!;

    expect(mejores).toMatchObject({ puesto: 3, entran: 2 });
    expect(mejores.filas).toEqual([]);
    expect(zonasConPosiciones(todas, [], COMPLETA).flatMap((z) => z.filas).some((f) => f.porMejorTercero)).toBe(false);
  });

  it('una zona con un solo resultado ya suma su tercero; las que no jugaron, no', () => {
    const mejores = mejoresEnVivo(todas, [ganadoPor('A', 11, 12), ganadoPor('C', 31, 32)], COMPLETA)!;

    expect(mejores.filas.map((f) => f.grupo).sort()).toEqual(['A', 'C']);
    // Hay 2 lugares y 2 filas: entran las dos.
    expect(mejores.filas.every((f) => f.porMejorTercero)).toBe(true);
  });

  it('cuenta un W.O. y un doble W.O. como resultado', () => {
    const walkover: PartidoEnZona = { grupo: 'A', jugadorAId: 11, jugadorBId: 12, ganadorId: 11, estado: 'WALKOVER', sets: [] };
    const doble: PartidoEnZona = { grupo: 'B', jugadorAId: 21, jugadorBId: 22, ganadorId: null, estado: 'DOBLE_WALKOVER', sets: [] };
    const pendiente: PartidoEnZona = { grupo: 'C', jugadorAId: 31, jugadorBId: 32, ganadorId: null, estado: 'PENDIENTE_COORDINACION', sets: [] };

    expect(mejoresEnVivo(todas, [walkover, doble, pendiente], COMPLETA)!.filas.map((f) => f.grupo).sort()).toEqual(['A', 'B']);
  });

  it('con todas las zonas con resultados, mejoresEnVivo y los cuadros coinciden con el cálculo sin filtro', () => {
    const partidos = LETRAS.split('').flatMap((_, z) => zonaJugada(z));
    const zonas = agruparZonas(todas, partidos);

    expect(mejoresDelPuestoSiguiente(zonas, COMPLETA, true)).toEqual(mejoresDelPuestoSiguiente(zonas, COMPLETA));
    expect(siembrasDeLosCuadros(todas, partidos, COMPLETA).campeonato).toHaveLength(16);
  });

  it('al armar los cuadros no se filtra: una zona sin resultados igual se compara', () => {
    const zonas = agruparZonas(todas, zonaJugada(0));

    expect(mejoresDelPuestoSiguiente(zonas, COMPLETA).filas).toHaveLength(7);
    expect(mejoresDelPuestoSiguiente(zonas, COMPLETA, true).filas).toHaveLength(1);
  });

  it('sin interruptor, o si los clasificados ya son potencia de 2, no hay tabla', () => {
    expect(mejoresEnVivo(todas, [], { ...COMPLETA, completarCampeonato: false })).toBeNull();
    const ocho = LETRAS.split('').concat('H').flatMap((letra, z) => inscriptos(letra, z * 4 + 1, ...[1, 2, 3, 4].map((p) => (z + 1) * 10 + p))).slice(0, 32);
    expect(mejoresEnVivo(ocho, [], COMPLETA)).toBeNull();
  });
});
