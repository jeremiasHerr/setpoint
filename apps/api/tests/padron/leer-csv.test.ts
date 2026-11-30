// Un CSV se decodifica antes de leerlo: xlsx lo toma como Windows-1252 y rompe las tildes en UTF-8.
import * as XLSX from 'xlsx';
import { describe, expect, it } from 'vitest';
import { leerHoja, leerHojas } from '../../src/modules/padron/importacion/leer-planilla';

const CSV = 'Jugador,Puntos\nMartín Pérez,50\n';

describe('leerHoja con un CSV', () => {
  it('en UTF-8 conserva las tildes', () => {
    const { filas } = leerHoja(Buffer.from(CSV, 'utf8'), 'ranking.csv');
    expect(filas[1].celdas).toEqual(['Martín Pérez', 50]);
  });

  it('en UTF-8 con BOM no deja el BOM en el primer encabezado', () => {
    const { filas } = leerHoja(Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(CSV, 'utf8')]), 'ranking.CSV');
    expect(filas[0].celdas).toEqual(['Jugador', 'Puntos']);
    expect(filas[1].celdas).toEqual(['Martín Pérez', 50]);
  });

  it('en Latin-1 conserva las tildes', () => {
    const { filas } = leerHoja(Buffer.from(CSV, 'latin1'), 'ranking.csv');
    expect(filas[1].celdas).toEqual(['Martín Pérez', 50]);
  });
});

describe('leerHojas con un xlsx', () => {
  it('sigue leyendo el libro como siempre', () => {
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, XLSX.utils.aoa_to_sheet([['Jugador', 'Puntos'], ['Martín Pérez', 50]]), 'Tercera');
    const buffer = XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
    const [hoja] = leerHojas(buffer, 'ranking.xlsx');
    expect(hoja.nombre).toBe('Tercera');
    expect(hoja.filas[1].celdas).toEqual(['Martín Pérez', 50]);
  });
});
