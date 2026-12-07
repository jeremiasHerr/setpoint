// La auditoría de la planilla de zonas, sin IA: un "modelo perfecto" (interprete-zonas.ts) lee los
// fixtures, y los casos mutados le rompen la interpretación o el texto a una zona que estaba bien.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { RespuestaZonas } from '@setpoint/shared';
import { describe, expect, it } from 'vitest';
import { auditarZonas } from '../../src/modules/padron/importacion/auditar-zonas';
import { celdasNumeradas, grillaDeTrozos, type Grilla } from '../../src/modules/padron/importacion/leer-grilla-zonas';
import { trozosDelPdf } from '../../src/modules/padron/importacion/leer-pdf';
import { interpretarCelda, respuestaPerfecta } from './interprete-zonas';

const FIXTURES = join(__dirname, '../fixtures');

const leerFixture = async (nombre: string) => grillaDeTrozos(await trozosDelPdf(readFileSync(join(FIXTURES, nombre))))!;
const auditar = (grilla: Grilla, respuesta = respuestaPerfecta(grilla)) => auditarZonas(grilla, respuesta);
const estados = (g: Grilla) => auditar(g).zonas.map((z) => `${z.letra}:${z.estado === 'segura' ? 'segura' : 'revisar'}`);
// Dónde está cada problema de una zona, como "fila:columna:total".
const lugares = (g: Grilla, z: number) => auditar(g).zonas[z].problemas.map((p) => `${p.fila ?? '-'}:${p.columna ?? '-'}:${p.total ?? '-'}`);

// Los números de celda de una zona y la grilla de la que salen.
const idDe = (g: Grilla, z: number, fila: number, columna: number) =>
  celdasNumeradas(g).find((c) => c.zona === z && c.fila === fila && c.columna === columna)!.id;

// Cambia el texto de una celda y devuelve la respuesta de un modelo perfecto que lee el texto nuevo.
function conTexto(g: Grilla, cambios: [z: number, fila: number, columna: number, texto: string | null][]) {
  const copia = structuredClone(g);
  for (const [z, i, j, texto] of cambios) copia.zonas[z].filas[i].celdas[j] = texto;
  return copia;
}

// Una zona armada a mano, para controlar cada resultado. Las celdas van por [fila][columna].
function grillaDeUnaZona(encabezado: string[], celdas: (string | null)[][], totales: string[][]): Grilla {
  return {
    titulo: 'TORNEO DE PRUEBA 2026 - TERCERA',
    mejoresTerceros: false,
    mejoresCuartos: false,
    zonas: [{ letra: 'A', encabezado, filas: encabezado.map((nombre, i) => ({ nombre, celdas: celdas[i], totales: totales[i] })) }],
  };
}

describe('auditarZonas con los PDF de POLENTA', () => {
  it('Tercera: A a E entran solas, F y G van a revisión', async () => {
    expect(estados(await leerFixture('11-zonas-tercera.pdf'))).toEqual(['A:segura', 'B:segura', 'C:segura', 'D:segura', 'E:segura', 'F:revisar', 'G:revisar']);
  });

  it('Tercera F: el abandono "6/3 4/6 Wo" se guarda completado, y la Dif SET de la fila 3 y la de la zona no cierran', async () => {
    const g = await leerFixture('11-zonas-tercera.pdf');
    const f = auditar(g).zonas[5];
    // La fila 1 (Maidana) cuenta el abandono completándolo (-5 / -24), así que se guarda completado: 6/3 4/6 y el
    // super tie-break 10-0 para quien siguió. La fila 3 dice -2 y da -3: un problema como cualquier otro.
    expect(f.problemas.map((p) => `${p.fila ?? '-'}:${p.total}:${p.planilla}/${p.sistema}`)).toEqual(['3:difSets:-2/-3', '-:difSets:1/0']);
    expect(f.problemas[0].detalle).toBe('La Dif SET no coincide con los resultados');
    const comoTexto = (sets?: { propios: number; rival: number; superTieBreak: boolean }[] | null) => sets?.map((s) => `${s.propios}/${s.rival}${s.superTieBreak ? 'S' : ''}`);
    expect(comoTexto(f.celdas[3][1]?.setsAGuardar)).toEqual(['3/6', '6/4', '10/0S']);
    expect(comoTexto(f.celdas[1][3]?.setsAGuardar)).toEqual(['6/3', '4/6', '0/10S']);
    // Los W.O. siguen sin sets.
    expect(f.celdas.flat().filter((c) => c?.tipo === 'walkover' && c.setsAGuardar)).toEqual([]);
    // La celda no dice quién siguió: ganó el jugador de la fila 3, el que suma el partido que falta.
    expect(f.celdas[3][1]?.ganador).toBe('fila');
    expect(f.celdas[1][3]?.ganador).toBe('columna');
  });

  it('Tercera G: el 2.º de la zona ganó 2 partidos por W.O. y la planilla dice 1, así que los partidos ganados suman 5 para 6 partidos', async () => {
    const g = await leerFixture('11-zonas-tercera.pdf');
    const z = auditar(g).zonas[6];
    expect(z.problemas).toEqual([
      expect.objectContaining({ fila: 1, total: 'partidosGanados', planilla: '1', sistema: '2' }),
      expect.objectContaining({ fila: null, total: 'partidosGanados', planilla: '5', sistema: '6' }),
    ]);
  });

  it('Tercera: el Wo de un solo lado de un partido no es un problema', async () => {
    const g = await leerFixture('11-zonas-tercera.pdf');
    // En la zona C, "6/0 6/0 Wo" está solo del lado del ganador y el otro dice "0/6 0/6".
    const celdas = g.zonas[2].filas.flatMap((f) => f.celdas).filter(Boolean) as string[];
    expect(celdas.some((c) => /wo/i.test(c)) && celdas.some((c) => c === '0/6 0/6')).toBe(true);
    const c = auditar(g).zonas[2];
    expect(c.problemas).toEqual([]);
    // Los dos lados quedan como W.O., también la celda del que perdió, que no tiene la marca: si no, el
    // torneo importado guardaba un jugado 0-6 0-6 cuando esa fila iba primero.
    expect([c.celdas[1][2]?.texto, c.celdas[1][2]?.tipo, c.celdas[2][1]?.texto, c.celdas[2][1]?.tipo]).toEqual(['6/0 6/0 Wo', 'walkover', '0/6 0/6', 'walkover']);
  });

  it('Segunda: A, B, C, E y G entran solas; D, F y H van a revisión', async () => {
    expect(estados(await leerFixture('10-zonas-segunda.pdf'))).toEqual(['A:segura', 'B:segura', 'C:segura', 'D:revisar', 'E:segura', 'F:revisar', 'G:segura', 'H:revisar']);
  });

  it('Segunda B: el abandono "6/3 2/0 Wo" se guarda completado y la zona entra sola', async () => {
    const g = await leerFixture('10-zonas-segunda.pdf');
    const b = auditar(g).zonas[1];
    expect(b.estado).toBe('segura');
    expect(b.celdas[1][2]?.setsAGuardar?.map((s) => `${s.propios}/${s.rival}`)).toEqual(['6/3', '6/0']);
  });

  it('Segunda D: un abandono "(g)/(P)" que ninguna fila cuenta completándolo se guarda sin sets', async () => {
    const g = await leerFixture('10-zonas-segunda.pdf');
    const d = auditar(g).zonas[3];
    // Una fila cuenta solo lo jugado y la otra está mal: se guarda como un W.O. (059) y las filas quedan marcadas.
    expect(d.celdas.flat().filter((c) => c?.setsAGuardar)).toEqual([]);
    expect(d.problemas).toEqual([
      expect.objectContaining({ fila: 0, total: 'difSets', planilla: '5', sistema: '6' }),
      expect.objectContaining({ fila: 0, total: 'difGames', planilla: '12', sistema: '25' }),
      expect.objectContaining({ fila: 1, total: 'difSets', planilla: '-1', sistema: '2' }),
      expect.objectContaining({ fila: 1, total: 'difGames', planilla: '20', sistema: '7' }),
      expect.objectContaining({ fila: null, total: 'difSets', planilla: '-4', sistema: '0' }),
    ]);
    // El texto dice quién ganó: "(g)" gana, "(P)" pierde.
    const conMarca = d.celdas.flat().filter((c) => c && /\(g\)/i.test(c.texto));
    expect(conMarca).toHaveLength(1);
    expect(conMarca[0]!.ganador).toBe('fila');
  });

  it('Segunda F: los totales cierran pero el puesto no, porque la planilla desempata por Dif game y el sistema por games ganados', async () => {
    const g = await leerFixture('10-zonas-segunda.pdf');
    const f = auditar(g).zonas[5];
    expect(f.problemas).toEqual([
      expect.objectContaining({ fila: 2, total: 'puesto', planilla: '4', sistema: '3' }),
      expect.objectContaining({ fila: 3, total: 'puesto', planilla: '3', sistema: '4' }),
    ]);
  });

  it('Segunda F: guarda la fila del sistema, con los games ganados que separan a los dos que la planilla da vuelta', async () => {
    const f = auditar(await leerFixture('10-zonas-segunda.pdf')).zonas[5];
    const [tercero, cuarto] = [f.jugadores[2].tabla!, f.jugadores[3].tabla!];
    expect(tercero.desempateConElSiguiente).toBe('games_ganados');
    expect(tercero.gamesGanados).toBeGreaterThan(cuarto.gamesGanados);
    expect([tercero.partidosJugados, cuarto.partidosJugados]).toEqual([3, 3]);
    expect(f.jugadores.find((j) => j.sistema.puesto === 4)!.tabla!.desempateConElSiguiente).toBeNull();
  });

  it('Segunda H: la Dif game de la fila 3 dice 11 y da 12, y la zona suma -1', async () => {
    const g = await leerFixture('10-zonas-segunda.pdf');
    expect(auditar(g).zonas[7].problemas).toEqual([
      expect.objectContaining({ fila: 2, total: 'difGames', planilla: '11', sistema: '12' }),
      expect.objectContaining({ fila: null, total: 'difGames', planilla: '-1', sistema: '0' }),
    ]);
  });

  it('cuenta jugadores, partidos y partidos jugados de cada zona, y guarda lo que calcula el sistema', async () => {
    const g = await leerFixture('11-zonas-tercera.pdf');
    const a = auditar(g).zonas[0];
    expect([a.jugadores.length, a.partidos, a.jugados]).toEqual([4, 6, 6]);
    expect(a.jugadores.map((j) => j.sistema)).toEqual(a.jugadores.map((j) => j.planilla));
    expect(a.celdas[0][0]).toBeNull();
    expect(a.celdas[0][1]?.sets.length).toBeGreaterThan(0);
  });
});

describe('auditarZonas, casos mutados sobre una zona correcta', () => {
  // La zona A de la Tercera: segura, sin Wo ni abandonos.
  const base = () => leerFixture('11-zonas-tercera.pdf');

  it('la zona sin tocar entra sola', async () => {
    expect(await lugares(await base(), 0)).toEqual([]);
  });

  it('C1: un marcador interpretado que no está escrito en su celda', async () => {
    const g = await base();
    const r = respuestaPerfecta(g);
    const celda = r.celdas.find((c) => c.id === idDe(g, 0, 0, 1))!;
    celda.sets[0].rival = 2;
    const z = auditar(g, r).zonas[0];
    expect(z.estado).toBe('para_revisar');
    expect(z.problemas[0]).toMatchObject({ fila: 0, columna: 1, detalle: 'El marcador que leyó la IA no está escrito en la celda' });
    expect(z.celdas[0][1]?.problema).toBe('El marcador que leyó la IA no está escrito en la celda');
  });

  it('C2: el espejo roto, porque el texto de un lado no es el del otro', async () => {
    const g = await base();
    const original = g.zonas[0].filas[1].celdas[0]!;
    const roto = conTexto(g, [[0, 1, 0, original.replace('1/6', '1/4')]]);
    const z = auditar(roto).zonas[0];
    expect(z.problemas.map((p) => p.detalle)).toContain('Los dos lados del cruce no cuentan lo mismo');
  });

  it('C2: una celda vacía de un solo lado es un problema, y dos vacías son un partido sin jugar', async () => {
    const g = await base();
    const unaVacia = conTexto(g, [[0, 1, 0, null]]);
    const z = auditar(unaVacia).zonas[0];
    expect(z.problemas[0]).toMatchObject({ fila: 1, columna: 0, detalle: 'La celda está vacía y la de enfrente tiene un resultado', sistema: '6/1 6/3' });

    const sinJugar = conTexto(g, [[0, 1, 0, null], [0, 0, 1, null]]);
    const z2 = auditar(sinJugar).zonas[0];
    expect(z2.jugados).toBe(5);
    expect(z2.celdas[0][1]?.tipo).toBe('sin_jugar');
    // Falta un partido: los totales de la planilla ya no cierran, pero la celda vacía no es el problema.
    expect(z2.problemas.every((p) => p.fila !== 0 || p.columna !== 1)).toBe(true);
  });

  it('un 6/5 no es un set posible', async () => {
    const g = await base();
    const roto = conTexto(g, [[0, 0, 1, '6/5 6/3'], [0, 1, 0, '5/6 3/6']]);
    const z = auditar(roto).zonas[0];
    expect(z.problemas.map((p) => p.detalle)).toContain('El set 1 (6/5) no es un resultado posible');
    expect(z.estado).toBe('para_revisar');
  });

  it('un super tie-break a 11 tampoco, ni un partido con un solo set', async () => {
    const g = await base();
    const z = auditar(conTexto(g, [[0, 0, 1, '6/1 4/6 11/9'], [0, 1, 0, '1/6 6/4 9/11']])).zonas[0];
    expect(z.problemas.map((p) => p.detalle)).toContain('El set 3 (11/9) no es un resultado posible');
    const uno = auditar(conTexto(g, [[0, 0, 1, '6/1'], [0, 1, 0, '1/6']])).zonas[0];
    expect(uno.problemas.map((p) => p.detalle)).toContain('El partido no termina como un mejor de 3 sets');
  });

  it('C4: una zona cuya Dif SET no suma cero', async () => {
    const g = await base();
    const roto = structuredClone(g);
    roto.zonas[0].filas[0].totales[1] = '6';
    const z = auditar(roto).zonas[0];
    expect(z.problemas.map((p) => `${p.fila ?? '-'}:${p.total}`)).toEqual(['0:difSets', '-:difSets']);
    expect(z.problemas[1]).toMatchObject({ planilla: '1', sistema: '0' });
  });

  it('un puesto distinto del de la planilla, con los dos puestos', async () => {
    const g = await base();
    const roto = structuredClone(g);
    roto.zonas[0].filas[0].totales[3] = '2';
    roto.zonas[0].filas[3].totales[3] = '1';
    const z = auditar(roto).zonas[0];
    expect(z.problemas).toEqual([
      expect.objectContaining({ fila: 0, total: 'puesto', planilla: '2', sistema: '1' }),
      expect.objectContaining({ fila: 3, total: 'puesto', planilla: '1', sistema: '2' }),
    ]);
    expect(z.jugadores[0].sistema.puesto).toBe(1);
  });

  it('un total que no es un número va a revisión', async () => {
    const g = await base();
    const roto = structuredClone(g);
    roto.zonas[0].filas[1].totales[2] = 'x';
    expect(auditar(roto).zonas[0].problemas[0]).toMatchObject({ fila: 1, total: 'difGames', detalle: 'El total no es un número' });
  });

  it('un W.O. que la IA leyó donde no hay ninguna marca cuenta como jugado: el tipo sale de las marcas escritas', async () => {
    // Haiku leía así algunos 6/0 6/0 sin "Wo" (eval del 29-11), y mandaba la zona a revisión de más.
    const g = await base();
    const r = respuestaPerfecta(g);
    r.celdas.find((c) => c.id === idDe(g, 0, 0, 1))!.tipo = 'walkover';
    const z = auditar(g, r).zonas[0];
    expect(z.problemas).toEqual([]);
    expect([z.celdas[0][1]?.tipo, z.celdas[1][0]?.tipo]).toEqual(['jugado', 'jugado']);
  });

  it('una marca que la IA se comió: la celda dice Wo y se leyó como jugada', async () => {
    const g = await leerFixture('11-zonas-tercera.pdf');
    const r = respuestaPerfecta(g);
    const conWo = celdasNumeradas(g).find((c) => /wo/i.test(c.texto))!;
    r.celdas.find((c) => c.id === conWo.id)!.tipo = 'jugado';
    const z = auditar(g, r).zonas[conWo.zona];
    expect(z.problemas.map((p) => p.detalle)).toContain('La celda tiene una marca (Wo, g o P) y la IA la leyó como un partido jugado');
  });

  it('la IA leyó otro ganador del que dice el texto', async () => {
    const g = await base();
    const r = respuestaPerfecta(g);
    r.celdas.find((c) => c.id === idDe(g, 0, 0, 1))!.ganador = 'columna';
    expect(auditar(g, r).zonas[0].problemas.map((p) => p.detalle)).toContain('La IA leyó otro ganador del que dice la celda');
  });

  it('un jugador que está en dos zonas, y un nombre del encabezado distinto del del renglón', async () => {
    const g = await base();
    const dos = structuredClone(g);
    dos.zonas[1].encabezado[0] = dos.zonas[0].encabezado[0];
    dos.zonas[1].filas[0].nombre = dos.zonas[0].encabezado[0];
    expect(auditar(dos).zonas.map((z) => z.problemas.some((p) => p.detalle === 'El jugador está en más de una zona'))).toEqual([true, true, false, false, false, false, false]);

    const distinto = structuredClone(g);
    distinto.zonas[0].filas[2].nombre = 'Otro Nombre';
    expect(auditar(distinto).zonas[0].problemas[0]).toMatchObject({ fila: 2, detalle: 'El nombre del encabezado no coincide con el del renglón', sistema: 'Otro Nombre' });
  });

  it('una zona de 2 jugadores no es una zona', () => {
    const g = grillaDeUnaZona(['Ana Pérez', 'Eva Ruiz'], [[null, '6/1 6/1'], ['1/6 1/6', null]], [['1', '2', '10', '1'], ['0', '-2', '-10', '2']]);
    expect(auditar(g).zonas[0].problemas.map((p) => p.detalle)).toContain('La zona tiene 2 jugadores: las zonas son de 3 o 4');
  });
});

describe('auditarZonas, problemas de toda la respuesta', () => {
  it('una celda sin interpretar, una que no está en el pedido y una repetida se reintentan', async () => {
    const g = await leerFixture('11-zonas-tercera.pdf');
    const r = respuestaPerfecta(g);
    const [primera, ...resto] = r.celdas;
    const a = auditar(g, { ...r, celdas: [...resto, resto[0], { ...primera, id: 9999 }] });
    expect(a.globales).toEqual([`Faltan las celdas ${primera.id}`, 'Devolviste celdas que no están en el pedido: 9999', `Devolviste más de una vez las celdas ${resto[0].id}`]);
    // La celda sin interpretar, además, marca su zona.
    expect(a.zonas[0].estado).toBe('para_revisar');
  });

  it('una zona sin devolver, y la IA que dice que no es una planilla de zonas', async () => {
    const g = await leerFixture('11-zonas-tercera.pdf');
    const r = respuestaPerfecta(g);
    const a = auditar(g, { ...r, esPlanillaDeZonas: false, motivo: 'es un ranking', zonas: r.zonas.slice(1) });
    expect(a.globales).toEqual(['Dijiste que no es una planilla de zonas (es un ranking), pero tiene 7 zonas', 'Faltan las zonas 0']);
  });

  it('una planilla sin zonas', () => {
    const vacia: Grilla = { titulo: '', zonas: [], mejoresTerceros: false, mejoresCuartos: false };
    const r: RespuestaZonas = { esPlanillaDeZonas: true, motivo: null, edicion: null, categoria: null, etapa: null, anio: null, zonas: [], celdas: [] };
    expect(auditar(vacia, r).globales).toEqual(['La planilla no tiene ninguna zona']);
  });

  it('un jugador que la IA no devolvió, con otro nombre o con un total copiado distinto', async () => {
    const g = await leerFixture('11-zonas-tercera.pdf');
    const r = respuestaPerfecta(g);
    r.zonas[0].jugadores = r.zonas[0].jugadores.filter((j) => j.fila !== 0);
    r.zonas[1].jugadores[1].apellido = 'Inventado';
    r.zonas[2].jugadores[2].difGames = 99;
    const a = auditar(g, r);
    expect(a.zonas[0].problemas[0]).toMatchObject({ fila: 0, detalle: 'La IA no devolvió al jugador' });
    expect(a.zonas[1].problemas[0]).toMatchObject({ fila: 1, detalle: 'El nombre que leyó la IA no es el de la planilla' });
    expect(a.zonas[2].problemas[0]).toMatchObject({ fila: 2, total: 'difGames', detalle: 'La IA leyó un total distinto del escrito' });
  });

  it('los nombres se comparan por sus palabras: la IA puede devolverlos en otro orden y sin coma', async () => {
    const g = await leerFixture('11-zonas-tercera.pdf');
    const r = respuestaPerfecta(g);
    const [ana] = r.zonas[0].jugadores;
    [ana.nombre, ana.apellido] = [ana.apellido, ana.nombre];
    expect(auditar(g, r).zonas[0].estado).toBe('segura');
  });
});

describe('auditarZonas, el abandono importado (decisión 166)', () => {
  // Ana le gana a Eva por abandono ("6/3 2/0 Wo": Ana ganaba y Eva dejó) y a Lía por 6/2 6/2; Eva le gana a Lía
  // por 6/4 6/4. Los totales de Ana y Eva cambian según cómo se cuente el abandono:
  //   sin sets (6-0 6-0):  Ana +4 sets y +20 games, Eva 0 y -8
  //   completar el set:    Ana +4 y +17,            Eva 0 y -5
  //   solo lo jugado:      Ana +3 y +13,            Eva +1 y -1
  const JUGADORES = ['Ana Pérez', 'Eva Ruiz', 'Lía Soto'];
  const CELDAS = [
    [null, '6/3 2/0 Wo', '6/2 6/2'],
    ['3/6 0/2 Wo', null, '6/4 6/4'],
    ['2/6 2/6', '4/6 4/6', null],
  ];
  const zona = (ana: string[], eva: string[]) => grillaDeUnaZona(JUGADORES, CELDAS, [ana, eva, ['0', '-4', '-12', '3']]);
  const marcador = (sets: { propios: number; rival: number }[] | null | undefined) => sets?.map((s) => `${s.propios}/${s.rival}`).join(' ');
  const resumen = (problemas: { fila: number | null; total: string | null; planilla: string | null; sistema: string | null }[]) =>
    problemas.map((p) => `${p.fila ?? '-'}:${p.total}:${p.planilla}/${p.sistema}`);

  it('si la planilla lo completó a favor de quien siguió, se guarda completado', () => {
    const a = auditar(zona(['2', '4', '17', '1'], ['1', '0', '-5', '2'])).zonas[0];
    expect(a.problemas).toEqual([]);
    expect(a.jugadores.map((j) => j.sistema.difGames)).toEqual([17, -5, -12]);
    // Los sets a guardar van desde el lado de cada celda.
    expect(marcador(a.celdas[0][1]?.setsAGuardar)).toBe('6/3 6/0');
    expect(marcador(a.celdas[1][0]?.setsAGuardar)).toBe('3/6 0/6');
    expect(a.celdas[0][2]?.setsAGuardar).toBeNull();
  });

  it('basta con que lo completado explique a uno de los dos: el otro queda con un problema normal', () => {
    const a = auditar(zona(['2', '4', '17', '1'], ['1', '0', '-8', '2'])).zonas[0];
    expect(marcador(a.celdas[0][1]?.setsAGuardar)).toBe('6/3 6/0');
    expect(resumen(a.problemas)).toEqual(['1:difGames:-8/-5', '-:difGames:-3/0']);
  });

  it('si la planilla lo cuenta como el sistema sin sets (6-0 6-0), se guarda sin sets y no es un problema', () => {
    const a = auditar(zona(['2', '4', '20', '1'], ['1', '0', '-8', '2'])).zonas[0];
    expect(a.problemas).toEqual([]);
    expect(a.celdas[0][1]?.setsAGuardar).toBeNull();
    expect(a.jugadores.map((j) => j.sistema.difGames)).toEqual([20, -8, -12]);
  });

  it('si la planilla contó solo lo jugado, no se completa: se guarda sin sets y las filas quedan marcadas', () => {
    const a = auditar(zona(['2', '3', '13', '1'], ['1', '1', '-1', '2'])).zonas[0];
    expect(a.celdas[0][1]?.setsAGuardar).toBeNull();
    expect(a.jugadores.map((j) => j.sistema.difSets)).toEqual([4, 0, -4]);
    expect(resumen(a.problemas)).toEqual(['0:difSets:3/4', '0:difGames:13/20', '1:difSets:1/0', '1:difGames:-1/-8']);
  });

  it('un total que no es de ninguna forma va a revisión', () => {
    const a = auditar(zona(['2', '4', '18', '1'], ['1', '0', '-8', '2'])).zonas[0];
    expect(resumen(a.problemas)).toEqual(['0:difGames:18/20', '-:difGames:-2/0']);
  });

  it('el abandono en el primer set se completa con el segundo 6-0 y el del tercero no se completa', () => {
    // "4/2 Wo": Ana siguió. Se completa 6/2 6/0.
    const g = grillaDeUnaZona(
      ['Ana Pérez', 'Eva Ruiz'],
      [[null, '4/2 Wo'], ['2/4 Wo', null]],
      [['1', '2', '10', '1'], ['0', '-2', '-8', '2']],
    );
    const a = auditar(g).zonas[0];
    expect(marcador(a.celdas[0][1]?.setsAGuardar)).toBe('6/2 6/0');
  });

  it('el ganador sin marca sale de los partidos ganados, sin que el modelo lo diga', () => {
    const a = auditar(zona(['2', '4', '20', '1'], ['1', '0', '-8', '2'])).zonas[0];
    expect(a.celdas[0][1]?.ganador).toBe('fila');
    expect(a.celdas[1][0]?.ganador).toBe('columna');
  });

  it('sin forma de saber quién ganó, la zona va a revisión', () => {
    // El cruce no dice quién siguió y los partidos ganados no se pueden leer: no hay de dónde sacarlo.
    const g = grillaDeUnaZona(
      JUGADORES,
      [[null, '6/3 4/6 Wo', null], ['3/6 6/4 Wo', null, null], [null, null, null]],
      [['x', '0', '0', '1'], ['x', '0', '0', '2'], ['0', '0', '0', '3']],
    );
    const r = respuestaPerfecta(g);
    expect(auditar(g, r).zonas[0].problemas.map((p) => p.detalle)).toContain('No se sabe quién ganó el partido');
  });
});

describe('auditarZonas, la interpretación de las celdas', () => {
  it('el modelo perfecto distingue un jugado, un W.O. y un abandono', () => {
    expect(interpretarCelda(1, '6/1 6/3').tipo).toBe('jugado');
    expect(interpretarCelda(2, '6/0 6/0 Wo')).toMatchObject({ tipo: 'walkover', ganador: 'fila' });
    expect(interpretarCelda(3, '0/6 0/6 Wo')).toMatchObject({ tipo: 'walkover', ganador: 'columna' });
    expect(interpretarCelda(4, '7/6 0/2 (g)')).toMatchObject({ tipo: 'abandono', ganador: 'fila' });
    expect(interpretarCelda(5, '6/7 2/0 (P)')).toMatchObject({ tipo: 'abandono', ganador: 'columna' });
    expect(interpretarCelda(6, '6/3 4/6 Wo')).toMatchObject({ tipo: 'abandono', ganador: null });
    expect(interpretarCelda(7, '7/5 2/6 10/9').sets.map((s) => s.superTieBreak)).toEqual([false, false, true]);
  });
});
