// De la planilla de zonas al torneo que se crea: cómo se emparejan los jugadores con el padrón, cómo
// quedan las zonas y la siembra, y qué partidos llevan resultado. Lógica pura, sin base.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { TerceroSet } from '@prisma/client';
import type { DatosResultado } from '@setpoint/shared';
import { describe, expect, it } from 'vitest';
import { auditarZonas } from '../../src/modules/padron/importacion/auditar-zonas';
import { grillaDeTrozos } from '../../src/modules/padron/importacion/leer-grilla-zonas';
import { trozosDelPdf } from '../../src/modules/padron/importacion/leer-pdf';
import { armarTorneo, type TorneoLeido } from '../../src/modules/padron/importacion/procesar-zonas';
import {
  armarZonas,
  darVuelta,
  setsDelAbandonoDesde,
  edicionDelTorneo,
  emparejar,
  impedimentoDelTorneo,
  planificarPartidos,
  resolverValores,
  sembrar,
  terceroSetDelTorneo,
  valoresPorDefecto,
  type PersonaDelPadron,
} from '../../src/modules/padron/importacion/torneo-en-curso';
import { respuestaPerfecta } from './interprete-zonas';

const persona = (id: number, nombre: string, apellido: string): PersonaDelPadron => ({ id, nombre, apellido, categoria: 'Tercera' });

const torneoDelFixture = async (archivo: string): Promise<TorneoLeido> => {
  const grilla = grillaDeTrozos(await trozosDelPdf(readFileSync(join(__dirname, '../fixtures', archivo))))!;
  const respuesta = { ...respuestaPerfecta(grilla), edicion: 'Verano 2026', categoria: 'Tercera', etapa: 'Verano', anio: 2026 };
  return armarTorneo(grilla, respuesta, auditarZonas(grilla, respuesta));
};

// Las mismas ids de siempre: el jugador de la fila f de la zona z.
const idDe = (z: number, f: number) => z * 10 + f + 1;

describe('emparejar', () => {
  const padron = [persona(1, 'Matías', 'Ibáñez'), persona(2, 'Lisandro', 'Ríos Pereyra'), persona(3, 'Mariana', 'Ruiz'), persona(4, 'Juan', 'Pérez')];

  it('vincula al del padrón con las mismas palabras, en cualquier orden, con o sin tildes y coma', () => {
    expect(emparejar('Ibáñez Matías', padron)).toEqual({ tipo: 'vincular', jugadorId: 1 });
    expect(emparejar('IBANEZ, MATIAS', padron)).toEqual({ tipo: 'vincular', jugadorId: 1 });
    expect(emparejar('Lisandro Ríos Pereyra', padron)).toEqual({ tipo: 'vincular', jugadorId: 2 });
  });

  it('crea al que no se parece a nadie', () => {
    expect(emparejar('Bruno Montenegro', padron)).toEqual({ tipo: 'crear' });
  });

  it('manda a revisión al que comparte un apellido con el padrón, con sus candidatos', () => {
    const resultado = emparejar('Franco Pérez', padron);
    expect(resultado).toMatchObject({ tipo: 'revisar', candidatos: [{ id: 4 }] });
  });

  it('manda a revisión al que solo contiene a alguien del padrón: no es seguro que sea el mismo', () => {
    // "Ana Ruiz" está dentro de "Mariana Ruiz", pero no es la misma persona.
    expect(emparejar('Ana Ruiz', padron)).toMatchObject({ tipo: 'revisar', candidatos: [{ id: 3 }] });
  });

  it('manda a revisión al que está dos veces en el padrón', () => {
    const repetido = [...padron, persona(5, 'Juan', 'Pérez')];
    const resultado = emparejar('Pérez Juan', repetido);
    expect(resultado).toMatchObject({ tipo: 'revisar', motivo: 'Hay más de un jugador con ese nombre en el padrón' });
    expect(resultado.tipo === 'revisar' && resultado.candidatos.map((c) => c.id)).toEqual([4, 5]);
  });

  it('con un apellido compuesto que comparte una palabra, también pide revisar', () => {
    expect(emparejar('Cristian Ríos', padron)).toMatchObject({ tipo: 'revisar', candidatos: [{ id: 2 }] });
  });

  it('con un error de tipeo va a revisión con el parecido, nunca se crea ni se vincula solo (decisión 186)', () => {
    const resultado = emparejar('Matias Ibañes', padron);
    expect(resultado).toMatchObject({ tipo: 'revisar', candidatos: [{ id: 1 }] });
    expect(resultado.tipo === 'revisar' && resultado.motivo).toBe('Se parece a Matías Ibáñez, del padrón');
    expect(emparejar('Lisandro Rios Pereira', padron)).toMatchObject({ tipo: 'revisar', candidatos: [{ id: 2 }] });
  });

  it('si no se parece a nadie sigue siendo nuevo, aunque comparta el nombre de pila', () => {
    expect(emparejar('Matías Fontaine', padron)).toEqual({ tipo: 'crear' });
  });
});

describe('armarZonas y siembra', () => {
  it('usa las letras de la planilla y ordena a los integrantes por siembra', () => {
    const zonas = armarZonas(
      [
        { letra: 'B', jugadorIds: [10, 11, 12] },
        { letra: 'A', jugadorIds: [20, 21, 22] },
      ],
      [21, 10, 22, 12, 20, 11],
    );
    expect(zonas.map((z) => z.grupo)).toEqual(['B', 'A']);
    expect(zonas[0].integrantes).toEqual([
      { jugadorId: 10, posicionSiembra: 2 },
      { jugadorId: 12, posicionSiembra: 4 },
      { jugadorId: 11, posicionSiembra: 6 },
    ]);
    expect(zonas[1].integrantes[0]).toEqual({ jugadorId: 21, posicionSiembra: 1 });
  });

  it('si falta una letra o se repite, pone A, B, C en el orden de la planilla', () => {
    expect(armarZonas([{ letra: 'A', jugadorIds: [1] }, { letra: 'a', jugadorIds: [2] }], [1, 2]).map((z) => z.grupo)).toEqual(['A', 'B']);
    expect(armarZonas([{ letra: null, jugadorIds: [1] }, { letra: 'C', jugadorIds: [2] }], [1, 2]).map((z) => z.grupo)).toEqual(['A', 'B']);
  });

  it('siembra de más a menos puntos y deja a los empatados al azar entre ellos', () => {
    const jugadores = [
      { jugadorId: 1, puntos: 0 },
      { jugadorId: 2, puntos: 100 },
      { jugadorId: 3, puntos: 50 },
      { jugadorId: 4, puntos: 50 },
      { jugadorId: 5, puntos: 0 },
    ];
    const orden = sembrar(jugadores, () => 0.4);
    expect(orden.slice(0, 1)).toEqual([2]);
    expect(new Set(orden.slice(1, 3))).toEqual(new Set([3, 4]));
    expect(new Set(orden.slice(3))).toEqual(new Set([1, 5]));
    // Con otro azar, el orden de los empatados cambia.
    const otro = sembrar(jugadores, () => 0.99);
    expect(new Set(otro.slice(1, 3))).toEqual(new Set([3, 4]));
    expect([...new Set([...orden, ...otro])].length).toBe(5);
  });
});

describe('planificarPartidos con la planilla de Tercera', () => {
  it('lee los 42 resultados, con W.O. y abandonos, sin sets guardados en esos', async () => {
    const torneo = await torneoDelFixture('11-zonas-tercera.pdf');
    const partidos = planificarPartidos(torneo, idDe, terceroSetDelTorneo(torneo));

    expect(partidos).toHaveLength(42);
    expect(partidos.every((p) => p.resultado !== null)).toBe(true);
    const tipos = new Set(partidos.map((p) => p.resultado!.tipo));
    expect(tipos).toContain('jugado');
    expect(tipos).toContain('abandono');
    // El ganador de un W.O. o un abandono es uno de los dos jugadores del cruce.
    for (const p of partidos) {
      if (p.resultado!.tipo === 'walkover' || p.resultado!.tipo === 'abandono') {
        expect([idDe(p.zona, p.i), idDe(p.zona, p.j)]).toContain(p.resultado!.ganadorId);
      }
    }
  });

  it('un W.O. marcado solo del lado del ganador se guarda como W.O., aunque la fila sea la del que perdió', async () => {
    const torneo = await torneoDelFixture('11-zonas-tercera.pdf');
    const partidos = planificarPartidos(torneo, idDe, terceroSetDelTorneo(torneo));
    // La Tercera tiene 9 W.O. y un abandono ("6/3 4/6 Wo"). Antes, los W.O. con la marca solo en la celda
    // del ganador se guardaban como un jugado 0-6 0-6 cuando la fila del que perdió iba primero.
    expect(partidos.filter((p) => p.resultado?.tipo === 'walkover')).toHaveLength(9);
    expect(partidos.filter((p) => p.resultado?.tipo === 'abandono')).toHaveLength(1);
    // La auditoría completó el abandono (decisión 166): se guarda con sus 3 sets, desde la fila 1; los W.O. no.
    const [abandono] = partidos.filter((p) => p.resultado?.tipo === 'abandono');
    expect(abandono.setsDelAbandono.map((s) => [s.gamesA, s.gamesB, s.esSuperTieBreak])).toEqual([[6, 3, false], [4, 6, false], [0, 10, true]]);
    expect(setsDelAbandonoDesde(abandono, false).map((s) => [s.gamesA, s.gamesB])).toEqual([[3, 6], [6, 4], [10, 0]]);
    expect(partidos.filter((p) => p.resultado?.tipo !== 'abandono' && p.setsDelAbandono.length > 0)).toEqual([]);
    // Zona E: la fila 1 no se presentó contra la fila 2, y su celda dice "0/6 0/6", sin la marca.
    const cruce = partidos.find((p) => p.zona === 4 && p.i === 1 && p.j === 2)!;
    expect(cruce.resultado).toEqual({ tipo: 'walkover', ganadorId: idDe(4, 2) });
  });

  it('orienta los sets desde el jugador de la fila, y darVuelta los pasa al otro', async () => {
    const torneo = await torneoDelFixture('11-zonas-tercera.pdf');
    const [primero] = planificarPartidos(torneo, idDe, TerceroSet.SUPER_TIEBREAK);
    const celda = torneo.zonas[0].celdas[0][1]!;
    expect(primero).toMatchObject({ zona: 0, i: 0, j: 1 });
    expect(primero.resultado).toMatchObject({ tipo: 'jugado' });
    const sets = (primero.resultado as Extract<DatosResultado, { tipo: 'jugado' }>).sets;
    expect(sets.map((s) => [s.gamesA, s.gamesB])).toEqual(celda.sets.map((s) => [s.propios, s.rival]));
    expect(sets.at(-1)!.esSuperTieBreak).toBe(celda.sets.length === 3);

    const vuelta = darVuelta(primero.resultado!) as Extract<DatosResultado, { tipo: 'jugado' }>;
    expect(vuelta.sets.map((s) => [s.gamesA, s.gamesB])).toEqual(celda.sets.map((s) => [s.rival, s.propios]));
    // Dos vueltas, el original.
    expect(darVuelta(vuelta)).toEqual(primero.resultado);
  });

  it('un cruce sin jugar queda sin resultado, y se cuenta aparte de los que no se pudieron cargar', async () => {
    const torneo = structuredClone(await torneoDelFixture('11-zonas-tercera.pdf'));
    // El cruce 0-1 de la zona A no se jugó.
    torneo.zonas[0].celdas[0][1] = { texto: '', tipo: 'sin_jugar', sets: [], setsAGuardar: null, ganador: null, problema: null };
    torneo.zonas[0].celdas[1][0] = { texto: '', tipo: 'sin_jugar', sets: [], setsAGuardar: null, ganador: null, problema: null };
    // El cruce 0-2 tiene un problema de celda: no se carga.
    torneo.zonas[0].celdas[0][2]!.problema = 'Los dos lados del cruce no cuentan lo mismo';

    const partidos = planificarPartidos(torneo, idDe, TerceroSet.SUPER_TIEBREAK);
    const sinResultado = partidos.filter((p) => p.resultado === null);

    expect(sinResultado.map((p) => [p.i, p.j, p.sinJugar, p.motivo])).toEqual([
      [0, 1, true, 'Todavía no se jugó'],
      [0, 2, false, 'Los dos lados del cruce no cuentan lo mismo'],
    ]);
  });

  it('un lado lleno y el otro no es un problema de celda: queda sin resultado', async () => {
    const torneo = structuredClone(await torneoDelFixture('11-zonas-tercera.pdf'));
    torneo.zonas[0].celdas[1][0] = { texto: '', tipo: 'sin_jugar', sets: [], setsAGuardar: null, ganador: null, problema: 'La celda está vacía y la de enfrente tiene un resultado' };

    const partidos = planificarPartidos(torneo, idDe, TerceroSet.SUPER_TIEBREAK);

    expect(partidos.filter((p) => p.resultado === null).map((p) => [p.i, p.j, p.sinJugar])).toEqual([[0, 1, false]]);
  });

  it('un resultado que no pasa las reglas del torneo queda sin resultado, con el motivo', async () => {
    const torneo = structuredClone(await torneoDelFixture('11-zonas-tercera.pdf'));
    // Un 6/5 no es un set posible: la carga a mano también lo rechaza.
    for (const [a, b] of [[0, 1], [1, 0]] as const) {
      const c = torneo.zonas[0].celdas[a][b]!;
      c.sets = [{ propios: a === 0 ? 6 : 5, rival: a === 0 ? 5 : 6, superTieBreak: false }, ...c.sets.slice(1)];
    }

    const [rechazado] = planificarPartidos(torneo, idDe, TerceroSet.SUPER_TIEBREAK).filter((p) => p.resultado === null);

    expect(rechazado).toMatchObject({ zona: 0, i: 0, j: 1, sinJugar: false });
    expect(rechazado.motivo).toBeTruthy();
  });

  it('un W.O. sin ganador queda sin resultado: no se sabe quién siguió', async () => {
    const torneo = structuredClone(await torneoDelFixture('11-zonas-tercera.pdf'));
    const wo = torneo.zonas.flatMap((z, zi) => z.celdas.flatMap((fila, i) => fila.flatMap((c, j) => (c && i < j && c.tipo === 'walkover' ? [{ zi, i, j }] : []))));
    const { zi, i, j } = wo[0];
    torneo.zonas[zi].celdas[i][j]!.ganador = null;
    torneo.zonas[zi].celdas[j][i]!.ganador = null;

    const sin = planificarPartidos(torneo, idDe, TerceroSet.SUPER_TIEBREAK).filter((p) => p.resultado === null);

    expect(sin.map((p) => [p.zona, p.i, p.j, p.motivo])).toEqual([[zi, i, j, 'No se sabe quién ganó']]);
  });

  it('el tercer set es un super tie-break si algún partido trae un tercero a 10 o más', async () => {
    const torneo = await torneoDelFixture('11-zonas-tercera.pdf');
    expect(terceroSetDelTorneo(torneo)).toBe(TerceroSet.SUPER_TIEBREAK);
    const sinTerceros = structuredClone(torneo);
    for (const z of sinTerceros.zonas) for (const fila of z.celdas) for (const c of fila) if (c) c.sets = c.sets.slice(0, 2);
    expect(terceroSetDelTorneo(sinTerceros)).toBe(TerceroSet.SUPER_TIEBREAK);
    const conSetCompleto = structuredClone(sinTerceros);
    conSetCompleto.zonas[0].celdas[0][1]!.sets = [{ propios: 6, rival: 4, superTieBreak: false }, { propios: 4, rival: 6, superTieBreak: false }, { propios: 6, rival: 3, superTieBreak: false }];
    expect(terceroSetDelTorneo(conSetCompleto)).toBe(TerceroSet.SET_COMPLETO);
  });
});

describe('valores del torneo', () => {
  it('con 7 zonas de 4 y la tabla de mejores terceros, completa el Campeonato; sin la tabla, no', async () => {
    const torneo = await torneoDelFixture('11-zonas-tercera.pdf');
    expect(valoresPorDefecto(torneo)).toEqual({
      crear: true,
      clasificanPorGrupo: 2,
      tieneComplementaria: true,
      completarCampeonato: true,
      categoria: null,
      etapa: null,
      zonasHasta: null,
      plazoPorRondaDias: 7,
      plazoGruposDias: 21,
    });
    expect(valoresPorDefecto({ ...torneo, mejoresTerceros: false }).completarCampeonato).toBe(false);
  });

  it('con 8 zonas de 4 el cuadro ya es de 16 y no hace falta completar', async () => {
    const torneo = await torneoDelFixture('10-zonas-segunda.pdf');
    expect(torneo.zonas).toHaveLength(8);
    expect(valoresPorDefecto(torneo).completarCampeonato).toBe(false);
  });

  it('lo elegido pisa el valor por defecto, y lo que no se manda vale el por defecto', async () => {
    const porDefecto = valoresPorDefecto(await torneoDelFixture('11-zonas-tercera.pdf'));
    expect(resolverValores(porDefecto, undefined)).toEqual(porDefecto);
    expect(resolverValores(porDefecto, { crear: false, clasificanPorGrupo: 1, plazoPorRondaDias: 5, zonasHasta: '2026-12-20', jugadores: {} })).toMatchObject({
      crear: false,
      clasificanPorGrupo: 1,
      tieneComplementaria: true,
      plazoPorRondaDias: 5,
      zonasHasta: '2026-12-20',
    });
  });

  it('la edición es la detectada o, si no, el torneo del calendario y el año, o el título', () => {
    expect(edicionDelTorneo({ edicion: 'Verano 2026', etapa: 'Verano', anio: 2026, titulo: 'X' }, 'a.pdf')).toBe('Verano 2026');
    expect(edicionDelTorneo({ edicion: null, etapa: 'Verano', anio: 2026, titulo: 'X' }, 'a.pdf')).toBe('Verano 2026');
    expect(edicionDelTorneo({ edicion: null, etapa: null, anio: null, titulo: 'TORNEO X' }, 'a.pdf')).toBe('TORNEO X');
    expect(edicionDelTorneo({ edicion: null, etapa: null, anio: null, titulo: '' }, 'Zonas.pdf')).toBe('Zonas');
  });

  it('dice por qué no se puede crear', async () => {
    const torneo = await torneoDelFixture('11-zonas-tercera.pdf');
    expect(impedimentoDelTorneo(torneo, null)).toBeNull();
    expect(impedimentoDelTorneo(torneo, 'no se pudo leer')).toBe('No se pudo leer la planilla');
        expect(impedimentoDelTorneo({ ...torneo, zonas: [] }, null)).toBe('La planilla no tiene zonas');
    const chica = structuredClone(torneo);
    chica.zonas[0].jugadores.pop();
    chica.zonas[0].jugadores.pop();
    expect(impedimentoDelTorneo(chica, null)).toBe('Las zonas tienen que ser de 3 o 4 jugadores');
  });
});
