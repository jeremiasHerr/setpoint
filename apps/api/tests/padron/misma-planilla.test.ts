import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { archivoRepetido } from '../../src/modules/padron/importacion/archivos-repetidos';
import { filasDeTrozos, trozosDelPdf } from '../../src/modules/padron/importacion/leer-pdf';
import { leerHoja, type FilaPlanilla } from '../../src/modules/padron/importacion/leer-planilla';
import { leerTexto } from '../../src/modules/padron/importacion/leer-texto';
import { claveDeRenglon, clavesDeHoja, hojasRepetidas, sonLaMismaPlanilla } from '../../src/modules/padron/importacion/misma-planilla';

const FIXTURES = join(__dirname, '../fixtures');
const fixture = (nombre: string) => readFileSync(join(FIXTURES, nombre));

const filas = (renglones: (string | number | null)[][]): FilaPlanilla[] => renglones.map((celdas, i) => ({ fila: i + 1, celdas }));

const NOMBRES = ['Martín Sanhueza', 'Diego Antileo', 'Juan Maffei', 'Lucas Painemil', 'Pablo Quiroga', 'Mario Huenchu'];
const ranking = (puntos: number[][], formato: (n: string) => string = (n) => n) =>
  filas([['Ranking Tercera', null, null], ['Jugador', 'Prim', 'Ver'], ...NOMBRES.map((n, i) => [formato(n), ...puntos[i]])]);
const PUNTOS_2025 = [[10, 15], [15, 10], [0, 100], [25, 50], [10, 10], [15, 0]];
const PUNTOS_2026 = [[15, 25], [10, 10], [50, 0], [25, 75], [10, 15], [0, 15]];

describe('claveDeRenglon', () => {
  it('ignora el orden de las palabras, las tildes, las mayúsculas, las comas y los puntos', () => {
    const a = claveDeRenglon(['SANHUEZA, Martín', 10, 15]);
    expect(a).toBe(claveDeRenglon(['Martin Sanhueza', 10, 15]));
    expect(a).toBe(claveDeRenglon(['martín', 'sanhueza.', 10, 15]));
  });

  it('cuenta los números y su orden', () => {
    expect(claveDeRenglon(['Martín Sanhueza', 10, 15])).not.toBe(claveDeRenglon(['Martín Sanhueza', 10, 25]));
    expect(claveDeRenglon(['Martín Sanhueza', 10, 15])).not.toBe(claveDeRenglon(['Martín Sanhueza', 15, 10]));
  });

  it('lee igual un número escrito como texto', () => {
    expect(claveDeRenglon(['Martín Sanhueza', '10', '15'])).toBe(claveDeRenglon(['Martín Sanhueza', 10, 15]));
  });

  it('ignora los renglones sin letras o sin números: títulos y encabezados', () => {
    expect(claveDeRenglon(['Ranking Tercera 2026', null])).toBeNull();
    expect(claveDeRenglon(['Jugador', 'Prim', 'Ver'])).toBeNull();
    expect(claveDeRenglon([1, 2, 3])).toBeNull();
  });
});

describe('sonLaMismaPlanilla', () => {
  it('el mismo ranking con los nombres escritos distinto es la misma planilla', () => {
    const a = ranking(PUNTOS_2026);
    const b = ranking(PUNTOS_2026, (n) => n.split(' ').reverse().join(', ').toUpperCase());
    expect(sonLaMismaPlanilla(a, b)).toBe(true);
  });

  it('dos temporadas con los mismos nombres y otros puntos no son la misma planilla', () => {
    expect(sonLaMismaPlanilla(ranking(PUNTOS_2025), ranking(PUNTOS_2026))).toBe(false);
  });

  it('alcanza con el 80% de los renglones de la más chica', () => {
    const completa = ranking(PUNTOS_2026);
    // 5 de 6 renglones comparables: 83%.
    const chica = completa.filter((f) => f.celdas[0] !== 'Mario Huenchu');
    expect(sonLaMismaPlanilla(chica, completa)).toBe(true);
    // Uno de los 5 cambiado: 4 de 5, el 80% justo.
    const editada = chica.map((f) => (f.celdas[0] === 'Pablo Quiroga' ? { ...f, celdas: ['Pablo Quiroga', 99, 99] } : f));
    expect(sonLaMismaPlanilla(editada, completa)).toBe(true);
    // Dos cambiados: 60%.
    const muy = editada.map((f) => (f.celdas[0] === 'Lucas Painemil' ? { ...f, celdas: ['Lucas Painemil', 98, 98] } : f));
    expect(sonLaMismaPlanilla(muy, completa)).toBe(false);
  });

  it('con menos de 5 renglones comparables no se compara', () => {
    const chica = filas(NOMBRES.slice(0, 4).map((n, i) => [n, ...PUNTOS_2026[i]]));
    expect(clavesDeHoja(chica).size).toBe(4);
    expect(sonLaMismaPlanilla(chica, chica)).toBe(false);
  });

  it('el PDF y el Excel del mismo ranking son la misma planilla', async () => {
    const excel = leerHoja(fixture('01-polenta-tercera.xlsx')).filas;
    const pdf = filasDeTrozos(await trozosDelPdf(fixture('08-pdf-exportado.pdf')));
    expect(clavesDeHoja(excel).size).toBeGreaterThan(20);
    expect(sonLaMismaPlanilla(excel, pdf)).toBe(true);
  });

  it('dos rankings distintos del mismo circuito no se confunden', () => {
    const tercera = leerHoja(fixture('01-polenta-tercera.xlsx')).filas;
    const otroOrden = leerHoja(fixture('02-columnas-en-otro-orden.xlsx')).filas;
    const texto = leerTexto(fixture('09-texto-pegado.txt').toString('utf8'));
    expect(sonLaMismaPlanilla(tercera, texto)).toBe(false);
    // Las mismas personas con las columnas en otro orden: los números en otro orden no son la misma fila.
    expect(sonLaMismaPlanilla(tercera, otroOrden)).toBe(false);
  });
});

describe('hojasRepetidas', () => {
  it('saltea la segunda en el orden del lote, contra la primera que se lee', () => {
    const a = ranking(PUNTOS_2026);
    const otra = ranking(PUNTOS_2025);
    const copia = ranking(PUNTOS_2026, (n) => n.toUpperCase());
    expect(hojasRepetidas([a, otra, copia, null, a])).toEqual([null, null, 0, null, 0]);
  });
});

describe('archivoRepetido', () => {
  const archivo = (nombre: string, texto: string) => ({ nombre, contenido: Buffer.from(texto) });

  it('encuentra el segundo archivo con el mismo contenido, aunque se llame distinto', () => {
    expect(archivoRepetido([archivo('a.xlsx', 'uno'), archivo('b.xlsx', 'dos'), archivo('copia de a.xlsx', 'uno')])).toBe('copia de a.xlsx');
  });

  it('con contenidos distintos no hay repetido', () => {
    expect(archivoRepetido([archivo('a.xlsx', 'uno'), archivo('b.xlsx', 'dos')])).toBeNull();
  });
});
