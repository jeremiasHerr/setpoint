// El lector de la grilla de zonas (planilla de un torneo en curso): rearma las zonas a partir del texto
// y su posición. Sin PDF: los trozos se arman a mano, con la geometría del PDF de POLENTA.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { celdasNumeradas, esPlanillaDeZonas, grillaDeTrozos } from '../../src/modules/padron/importacion/leer-grilla-zonas';
import { trozosDelPdf, type Trozo } from '../../src/modules/padron/importacion/leer-pdf';

const FIXTURES = join(__dirname, '../fixtures');

// Un texto con su [x0, x1]: el centro de cada celda es lo que la ubica.
type T = [string, number, number];
const renglon = (y: number, trozos: T[]): Trozo[] => trozos.map(([texto, x0, x1]) => ({ texto, x0, x1, y, pagina: 1 }));
const ROTULOS: T[] = [['Partidos ganados', 400, 455], ['Dif SET', 460, 490], ['Dif game', 495, 530], ['Puesto', 540, 565]];

// Una zona de 4 con las columnas centradas en 170, 240, 310 y 380.
const COLUMNAS = [170, 240, 310, 380];
const CENTROS_DE_TOTALES = [428, 475, 512, 552];
const centrada = (texto: string, centro: number, ancho = texto.length * 4): T => [texto, centro - ancho / 2, centro + ancho / 2];
const nombres = (...n: string[]): T[] => n.map((x, i) => centrada(x, COLUMNAS[i], 60));

function zona(y: number, jugadores: string[], filas: (T | null)[][], totales: string[][], letra?: string): Trozo[] {
  return [
    ...renglon(y, [...nombres(...jugadores), ...ROTULOS]),
    ...filas.flatMap((celdas, i) => {
      const propios: T[] = [[jugadores[i], 54, 54 + jugadores[i].length * 4]];
      const tot: T[] = totales[i].map((t, k) => centrada(t, CENTROS_DE_TOTALES[k], t.length * 4));
      // La letra de la zona es un texto suelto a la izquierda del tercer renglón.
      const delante: T[] = i === 2 && letra ? [[letra, 30, 37]] : [];
      return renglon(y - 9 * (i + 1), [...delante, ...propios, ...celdas.filter((c): c is T => c !== null), ...tot]);
    }),
  ];
}

const JUGADORES = ['Ana Pérez', 'Eva Ruiz', 'Lía Soto', 'Mía Vega'];
const SIN_CELDAS = Array(4).fill([null, null, null, null]);
const TOTALES_VACIOS = Array(4).fill(['0', '0', '0', '1']);

describe('grillaDeTrozos', () => {
  it('ubica cada celda por su centro: dos marcadores de distinto ancho caen en la misma columna', () => {
    const trozos = [
      ...renglon(780, [['ZONA', 27, 50], ['TORNEO POLENTA VERANO 2026 - TERCERA', 205, 400]]),
      ...zona(
        760,
        JUGADORES,
        [
          [null, centrada('7/5 2/6 10/9', 240), centrada('6/1 6/3', 310), centrada('6/4 6/2', 380)],
          [centrada('5/7 6/2 9/10', 170), null, centrada('6/7 2/6', 310), centrada('6/0 6/0 Wo', 380)],
          [centrada('1/6 3/6', 170), centrada('7/6 6/2', 240), null, centrada('6/3 6/3', 380)],
          [centrada('4/6 2/6', 170), centrada('0/6 0/6', 240), centrada('3/6 3/6', 310), null],
        ],
        [['3', '5', '11', '1'], ['1', '-2', '-8', '3'], ['0', '-5', '-8', '4'], ['2', '2', '5', '2']],
        'A',
      ),
    ];
    const grilla = grillaDeTrozos(trozos)!;

    expect(grilla.titulo).toBe('TORNEO POLENTA VERANO 2026 - TERCERA');
    expect(grilla.zonas).toHaveLength(1);
    const [z] = grilla.zonas;
    expect(z.letra).toBe('A');
    expect(z.encabezado).toEqual(JUGADORES);
    // La diagonal queda vacía y cada marcador en su columna.
    expect(z.filas.map((f) => f.celdas)).toEqual([
      [null, '7/5 2/6 10/9', '6/1 6/3', '6/4 6/2'],
      ['5/7 6/2 9/10', null, '6/7 2/6', '6/0 6/0 Wo'],
      ['1/6 3/6', '7/6 6/2', null, '6/3 6/3'],
      ['4/6 2/6', '0/6 0/6', '3/6 3/6', null],
    ]);
    expect(z.filas.map((f) => f.totales)).toEqual([
      ['3', '5', '11', '1'],
      ['1', '-2', '-8', '3'],
      ['0', '-5', '-8', '4'],
      ['2', '2', '5', '2'],
    ]);
    expect(z.filas.map((f) => f.nombre)).toEqual(JUGADORES);
  });

  it('una celda vacía fuera de la diagonal queda vacía y no corre las de al lado', () => {
    const trozos = zona(
      760,
      JUGADORES,
      [
        [null, centrada('6/1 6/3', 240), null, centrada('6/4 6/2', 380)],
        [centrada('1/6 3/6', 170), null, null, null],
        [null, null, null, null],
        [centrada('4/6 2/6', 170), null, null, null],
      ],
      TOTALES_VACIOS,
    );
    const [z] = grillaDeTrozos(trozos)!.zonas;
    expect(z.filas[0].celdas).toEqual([null, '6/1 6/3', null, '6/4 6/2']);
    expect(z.filas[2].celdas).toEqual([null, null, null, null]);
    expect(z.letra).toBeNull();
  });

  it('lee varias zonas, una letra para cada una, y las zonas de 3', () => {
    const tres = ['Ana Pérez', 'Eva Ruiz', 'Lía Soto'];
    const celdasDeTres: T[][] = [
      [centrada('6/1 6/1', 240), centrada('6/2 6/2', 310)],
      [centrada('1/6 1/6', 170), centrada('6/3 6/3', 310)],
      [centrada('2/6 2/6', 170), centrada('3/6 3/6', 240)],
    ];
    const de3: Trozo[] = [
      ...renglon(700, [...nombres(...tres), ...ROTULOS]),
      ...tres.flatMap((nombre, i) =>
        renglon(691 - 9 * i, [
          ...(i === 2 ? ([['B', 30, 37]] as T[]) : []),
          [nombre, 54, 100],
          ...celdasDeTres[i],
          ...['2', '4', '16', '1'].map((t, k) => centrada(t, CENTROS_DE_TOTALES[k], 8)),
        ]),
      ),
    ];
    const grilla = grillaDeTrozos([...zona(760, JUGADORES, SIN_CELDAS, TOTALES_VACIOS, 'A'), ...de3])!;
    expect(grilla.zonas.map((z) => [z.letra, z.encabezado.length])).toEqual([['A', 4], ['B', 3]]);
    expect(grilla.zonas[1].filas[0].celdas).toEqual([null, '6/1 6/1', '6/2 6/2']);
  });

  it('detecta las tablas de mejores terceros y mejores cuartos, y no las confunde con zonas', () => {
    const base = zona(760, JUGADORES, SIN_CELDAS, TOTALES_VACIOS, 'A');
    const sin = grillaDeTrozos(base)!;
    expect([sin.mejoresTerceros, sin.mejoresCuartos]).toEqual([false, false]);

    const con = grillaDeTrozos([
      ...base,
      ...renglon(500, [['MEJORES TERCEROS', 164, 240]]),
      ...renglon(490, [['Lía Soto', 54, 90], ['1', 163, 167], ['-1', 231, 237], ['4', 298, 302]]),
      ...renglon(400, [['MEJORES CUARTOS', 165, 240]]),
    ])!;
    expect([con.mejoresTerceros, con.mejoresCuartos]).toEqual([true, true]);
    expect(con.zonas).toHaveLength(1);
  });

  it('un ranking no es una planilla de zonas', () => {
    const ranking = [
      ...renglon(700, [['Jugador', 50, 90], ['Prim 25', 100, 140], ['Total', 200, 230]]),
      ...renglon(680, [['Ana Pérez', 50, 95], ['10', 128, 140], ['10', 218, 230]]),
    ];
    expect(esPlanillaDeZonas(ranking)).toBe(false);
    expect(grillaDeTrozos(ranking)).toBeNull();
  });
});

describe('celdasNumeradas', () => {
  it('numera de a una las celdas con texto, por zona, fila y columna', () => {
    const grilla = grillaDeTrozos(
      zona(760, JUGADORES, [[null, centrada('6/1 6/3', 240), null, null], [centrada('1/6 3/6', 170), null, null, null], [null, null, null, null], [null, null, null, null]], TOTALES_VACIOS),
    )!;
    expect(celdasNumeradas(grilla)).toEqual([
      { id: 1, zona: 0, fila: 0, columna: 1, texto: '6/1 6/3' },
      { id: 2, zona: 0, fila: 1, columna: 0, texto: '1/6 3/6' },
    ]);
  });
});

// Los fixtures son los PDF de POLENTA con los nombres cambiados (scripts/anonimizar-zonas.ts).
describe('los PDF de zonas de los fixtures', () => {
  it('la Tercera trae 7 zonas de 4 con las tablas de mejores terceros y cuartos', async () => {
    const grilla = grillaDeTrozos(await trozosDelPdf(readFileSync(join(FIXTURES, '11-zonas-tercera.pdf'))))!;
    expect(grilla.titulo).toBe('TORNEO POLENTA VERANO 2026 - TERCERA');
    expect(grilla.zonas.map((z) => z.letra)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    expect(
      grilla.zonas.every((z) => z.encabezado.length === 4 && z.filas.every((f) => f.celdas.filter(Boolean).length === 3 && f.totales.every((t) => t !== null))),
    ).toBe(true);
    expect([grilla.mejoresTerceros, grilla.mejoresCuartos]).toEqual([true, true]);
  });

  it('el PDF del ranking no es una planilla de zonas: sigue por su camino', async () => {
    expect(grillaDeTrozos(await trozosDelPdf(readFileSync(join(FIXTURES, '08-pdf-exportado.pdf'))))).toBeNull();
  });

  it('la Segunda trae 8 zonas de 4, con los nombres en mayúscula, y sin tablas de mejores', async () => {
    const grilla = grillaDeTrozos(await trozosDelPdf(readFileSync(join(FIXTURES, '10-zonas-segunda.pdf'))))!;
    expect(grilla.zonas.map((z) => z.letra)).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']);
    expect(grilla.zonas[0].encabezado.every((n) => n === n.toUpperCase())).toBe(true);
    expect([grilla.mejoresTerceros, grilla.mejoresCuartos]).toEqual([false, false]);
  });
});
