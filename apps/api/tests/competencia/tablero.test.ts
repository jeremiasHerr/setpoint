import { describe, expect, it } from 'vitest';
import {
  archivoDelTorneoImportado,
  avanceDelTorneo,
  diasHasta,
  plazoQueCorre,
  porUrgencia,
  situacionDelPartido,
  type PartidoDelAvance,
  type PartidoParaElTablero,
} from '../../src/modules/competencia/tablero';

const HOY = '2026-10-30';
// Las fechas límite se guardan como la medianoche UTC del último día.
const limite = (dia: string) => new Date(`${dia}T00:00:00.000Z`);

const partido = (cambios: Partial<PartidoParaElTablero> = {}): PartidoParaElTablero => ({
  estado: 'PENDIENTE_COORDINACION',
  jugadorAId: 1,
  jugadorBId: 2,
  fechaLimite: limite('2026-11-05'),
  fechaAcordada: null,
  ...cambios,
});

describe('diasHasta', () => {
  it('cuenta los días hasta la fecha límite: 0 si vence hoy, negativo si ya venció', () => {
    expect(diasHasta(limite('2026-11-05'), HOY)).toBe(6);
    expect(diasHasta(limite(HOY), HOY)).toBe(0);
    expect(diasHasta(limite('2026-10-29'), HOY)).toBe(-1);
  });

  it('no se corre con el cambio de mes', () => {
    expect(diasHasta(limite('2026-11-01'), HOY)).toBe(2);
  });
});

describe('situacionDelPartido', () => {
  it('con resultado está jugado, aunque haya vencido: W.O. y abandono también', () => {
    for (const estado of ['JUGADA', 'WALKOVER', 'ABANDONO'] as const) {
      expect(situacionDelPartido(partido({ estado, fechaLimite: limite('2026-10-01') }), HOY)).toBe('jugado');
    }
  });

  it('sin resultado y con la fecha límite pasada, está vencido (decisión 060)', () => {
    expect(situacionDelPartido(partido({ fechaLimite: limite('2026-10-29') }), HOY)).toBe('vencido');
  });

  it('el día de la fecha límite todavía no venció', () => {
    expect(situacionDelPartido(partido({ fechaLimite: limite(HOY) }), HOY)).toBe('sin_coordinar');
  });

  it('una fecha acordada que no se jugó a tiempo también vence', () => {
    const acordado = partido({ estado: 'CONFIRMADA', fechaAcordada: new Date('2026-10-20T18:00:00Z'), fechaLimite: limite('2026-10-25') });
    expect(situacionDelPartido(acordado, HOY)).toBe('vencido');
  });

  describe('falta cargar (decisión 151)', () => {
    const AHORA = new Date('2026-10-30T15:00:00Z');

    it('con la fecha acordada ya pasada y sin resultado, falta cargar', () => {
      const p = partido({ estado: 'CONFIRMADA', fechaAcordada: new Date('2026-10-28T18:00:00Z'), fechaLimite: limite('2026-11-05') });
      expect(situacionDelPartido(p, HOY, AHORA)).toBe('falta_cargar');
    });

    it('con la fecha acordada en el futuro, sigue con fecha', () => {
      const p = partido({ estado: 'CONFIRMADA', fechaAcordada: new Date('2026-10-30T18:00:00Z') });
      expect(situacionDelPartido(p, HOY, AHORA)).toBe('con_fecha');
    });

    it('gana sobre vencido: la fecha pasó y también la fecha límite', () => {
      const p = partido({ estado: 'CONFIRMADA', fechaAcordada: new Date('2026-10-20T18:00:00Z'), fechaLimite: limite('2026-10-25') });
      expect(situacionDelPartido(p, HOY, AHORA)).toBe('falta_cargar');
    });

    it('sin fecha acordada y con el plazo vencido, sigue vencido', () => {
      expect(situacionDelPartido(partido({ fechaLimite: limite('2026-10-25') }), HOY, AHORA)).toBe('vencido');
    });

    it('con resultado está jugado, aunque la fecha haya pasado', () => {
      const p = partido({ estado: 'JUGADA', fechaAcordada: new Date('2026-10-20T18:00:00Z') });
      expect(situacionDelPartido(p, HOY, AHORA)).toBe('jugado');
    });
  });

  it('con fecha anotada o confirmada, y dentro del plazo, tiene fecha', () => {
    expect(situacionDelPartido(partido({ estado: 'ANOTADA' }), HOY)).toBe('con_fecha');
    expect(situacionDelPartido(partido({ fechaAcordada: new Date('2026-11-02T18:00:00Z') }), HOY)).toBe('con_fecha');
  });

  it('un partido de cuadro sin sus dos jugadores está esperando, aunque haya pasado su plazo', () => {
    expect(situacionDelPartido(partido({ jugadorBId: null, fechaLimite: limite('2026-10-01') }), HOY)).toBe('esperando');
  });

  it('sin fecha límite nunca vence', () => {
    expect(situacionDelPartido(partido({ fechaLimite: null }), HOY)).toBe('sin_coordinar');
  });
});

describe('plazoQueCorre', () => {
  it('es la fecha límite más cercana de lo que todavía se puede jugar', () => {
    const plazo = plazoQueCorre(
      [
        partido({ fechaLimite: limite('2026-11-12') }),
        partido({ fechaLimite: limite('2026-11-05') }),
        // Los jugados y los que esperan jugadores no cuentan.
        partido({ estado: 'JUGADA', fechaLimite: limite('2026-11-01') }),
        partido({ jugadorAId: null, fechaLimite: limite('2026-11-02') }),
      ],
      HOY,
    );
    expect(plazo).toEqual({ fechaLimite: '2026-11-05', dias: 6 });
  });

  it('con un vencido, el plazo ya pasó', () => {
    expect(plazoQueCorre([partido({ fechaLimite: limite('2026-10-27') })], HOY)).toEqual({ fechaLimite: '2026-10-27', dias: -3 });
  });

  it('sin nada pendiente, o sin fechas límite, no hay plazo', () => {
    expect(plazoQueCorre([partido({ estado: 'JUGADA' })], HOY)).toBeNull();
    expect(plazoQueCorre([partido({ fechaLimite: null })], HOY)).toBeNull();
  });
});

describe('porUrgencia', () => {
  it('va del plazo más viejo al más nuevo, y los que no tienen plazo al final', () => {
    const ordenados = porUrgencia([
      { id: 1, dias: 6 },
      { id: 2, dias: null },
      { id: 3, dias: -3 },
      { id: 4, dias: -1 },
    ]);
    expect(ordenados.map((p) => p.id)).toEqual([3, 4, 1, 2]);
  });

  it('con el mismo plazo, respeta el orden en que llegaron', () => {
    const ordenados = porUrgencia([
      { id: 1, dias: 6 },
      { id: 2, dias: 6 },
      { id: 3, dias: 6 },
    ]);
    expect(ordenados.map((p) => p.id)).toEqual([1, 2, 3]);
  });
});

describe('avanceDelTorneo', () => {
  let siguienteId = 1;
  const deZona = (cambios: Partial<PartidoParaElTablero> = {}, grupo = 'A', id = siguienteId++): PartidoDelAvance => ({
    ...partido(cambios),
    id,
    grupo,
    cuadro: null,
    ronda: null,
  });
  const deCuadro = (cuadro: PartidoDelAvance['cuadro'], ronda: number, cambios: Partial<PartidoParaElTablero> = {}, id = siguienteId++): PartidoDelAvance => ({
    ...partido(cambios),
    id,
    grupo: null,
    cuadro,
    ronda,
  });

  it('cuenta los partidos del torneo entero, los jugados y los vencidos, como el tablero', () => {
    const avance = avanceDelTorneo(
      [
        deZona({ estado: 'JUGADA' }),
        deZona({ estado: 'WALKOVER' }),
        deZona({ fechaLimite: limite('2026-10-29') }),
        deZona({ estado: 'ANOTADA' }),
      ],
      HOY,
    );
    expect(avance).toMatchObject({ partidos: 4, jugados: 2, vencidos: 1 });
  });

  it('en las zonas, el plazo es el de la fase de grupos y no hay ronda', () => {
    const avance = avanceDelTorneo([deZona({ estado: 'JUGADA' }), deZona()], HOY);
    expect(avance.plazo).toEqual({ fechaLimite: '2026-11-05', dias: 6 });
    expect(avance.ronda).toBeNull();
  });

  it('en los cuadros, la ronda es la del partido pendiente que vence primero: la más atrasada', () => {
    const avance = avanceDelTorneo(
      [
        // El principal ya está en la final; al consuelo le falta una semifinal, que vence antes.
        deCuadro('CAMPEONATO', 1, { estado: 'JUGADA', fechaLimite: limite('2026-10-22') }),
        deCuadro('CAMPEONATO', 2, { estado: 'JUGADA', fechaLimite: limite('2026-10-29') }),
        deCuadro('CAMPEONATO', 3, { fechaLimite: limite('2026-11-05') }),
        deCuadro('COMPLEMENTARIA', 1, { estado: 'JUGADA', fechaLimite: limite('2026-10-29') }),
        deCuadro('COMPLEMENTARIA', 2, { fechaLimite: limite('2026-11-01') }),
      ],
      HOY,
    );
    expect(avance.plazo).toEqual({ fechaLimite: '2026-11-01', dias: 2 });
    expect(avance.ronda).toEqual({ ronda: 2, rondas: 2 });
  });

  it('un partido que espera a sus jugadores no marca la ronda', () => {
    const avance = avanceDelTorneo(
      [deCuadro('CAMPEONATO', 1, { fechaLimite: limite('2026-11-05') }), deCuadro('CAMPEONATO', 2, { jugadorAId: null, fechaLimite: limite('2026-11-01') })],
      HOY,
    );
    expect(avance.ronda).toEqual({ ronda: 1, rondas: 2 });
  });

  it('con todo jugado no hay plazo ni ronda', () => {
    const avance = avanceDelTorneo([deCuadro('CAMPEONATO', 1, { estado: 'JUGADA' })], HOY);
    expect(avance).toEqual({
      partidos: 1,
      jugados: 1,
      vencidos: 0,
      plazo: null,
      ronda: null,
      zonas: [],
      cuadros: [{ cuadro: 'campeonato', rondas: [['jugado']] }],
    });
  });

  it('desglosa las zonas en orden de letra, con la situación de cada partido en orden de id', () => {
    const avance = avanceDelTorneo(
      [
        deZona({ estado: 'ANOTADA' }, 'B', 5),
        deZona({ estado: 'JUGADA' }, 'A', 3),
        deZona({ fechaLimite: limite('2026-10-29') }, 'A', 2),
        deZona({}, 'B', 4),
      ],
      HOY,
    );
    expect(avance.zonas).toEqual([
      { grupo: 'A', partidos: ['vencido', 'jugado'] },
      { grupo: 'B', partidos: ['sin_coordinar', 'con_fecha'] },
    ]);
    expect(avance.cuadros).toEqual([]);
  });

  it('desglosa los cuadros por ronda, con byes, y el consuelo después del Campeonato', () => {
    const avance = avanceDelTorneo(
      [
        deCuadro('COMPLEMENTARIA', 1, { estado: 'JUGADA' }, 10),
        deCuadro('COMPLEMENTARIA', 2, { jugadorAId: null }, 11),
        // Campeonato de 6: dos partidos en la ronda 1 (los otros dos pasan por bye), dos en semis y la final.
        deCuadro('CAMPEONATO', 3, {}, 3),
        deCuadro('CAMPEONATO', 2, { jugadorBId: null }, 2),
        deCuadro('CAMPEONATO', 1, { estado: 'WALKOVER' }, 1),
        deCuadro('CAMPEONATO', 2, { estado: 'ANOTADA' }, 4),
        deCuadro('CAMPEONATO', 1, {}, 5),
      ],
      HOY,
    );
    expect(avance.cuadros).toEqual([
      { cuadro: 'campeonato', rondas: [['jugado', 'sin_coordinar'], ['esperando', 'con_fecha'], ['sin_coordinar']] },
      { cuadro: 'complementaria', rondas: [['jugado'], ['esperando']] },
    ]);
    expect(avance.zonas).toEqual([]);
  });
});

describe('archivoDelTorneoImportado', () => {
  const hoja = (archivoNombre: string, categoria: string, edicion = 'Verano 2026') => ({
    archivoNombre,
    resumen: { torneo: { edicion, etapa: null, anio: null, titulo: null, categoria } },
  });
  const torneo = { edicion: 'Verano 2026', categoria: 'Tercera' };

  it('toma el archivo de la hoja con la edición y la categoría del torneo', () => {
    const hojas = [hoja('10-zonas-segunda.pdf', 'Segunda'), hoja('11-zonas-tercera.pdf', 'tercera')];
    expect(archivoDelTorneoImportado(torneo, hojas, 'lote.zip')).toBe('11-zonas-tercera.pdf');
  });

  it('sin hoja que coincida, usa el archivo de la importación', () => {
    expect(archivoDelTorneoImportado(torneo, [{ archivoNombre: 'ranking.xlsx', resumen: {} }], 'ranking.xlsx')).toBe('ranking.xlsx');
    expect(archivoDelTorneoImportado(torneo, [hoja('otro.pdf', 'Tercera', 'Otoño 2026')], 'lote.zip')).toBe('lote.zip');
  });
});
