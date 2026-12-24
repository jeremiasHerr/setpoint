import * as XLSX from 'xlsx';
import { describe, expect, it } from 'vitest';
import { armarExcel, nombresDeHoja } from '../../src/lib/excel';

const celda = (archivo: Buffer, ref: string) => {
  const libro = XLSX.read(archivo, { type: 'buffer', cellNF: true });
  return libro.Sheets[libro.SheetNames[0]][ref] as XLSX.CellObject;
};

describe('armarExcel', () => {
  const archivo = armarExcel([
    {
      nombre: 'Prueba',
      encabezado: ['Texto', 'Número', 'Fecha', 'Plata', 'Vacía'],
      filas: [['=1+1', 15, { dia: '2026-12-24' }, { plata: 45000 }, null]],
    },
  ]);

  it('guarda las fechas como fechas, sin correrlas un día', () => {
    expect(celda(archivo, 'C2')).toMatchObject({ t: 'n', w: '24/12/2026' });
  });

  it('guarda los números y la plata como números, para poder sumarlos', () => {
    expect(celda(archivo, 'B2')).toMatchObject({ t: 'n', v: 15 });
    expect(celda(archivo, 'D2')).toMatchObject({ t: 'n', v: 45000, w: '$45,000' });
  });

  it('guarda como texto un nombre que parece una fórmula', () => {
    expect(celda(archivo, 'A2')).toMatchObject({ t: 's', v: '=1+1' });
    expect(celda(archivo, 'A2').f).toBeUndefined();
  });

  it('deja vacía la celda que no tiene nada', () => {
    expect(celda(archivo, 'E2')).toBeUndefined();
  });
});

describe('nombresDeHoja', () => {
  it('saca los signos que Excel no acepta y no repite nombres', () => {
    expect(nombresDeHoja(['+35 / A', 'Tercera', 'tercera'])).toEqual(['+35 - A', 'Tercera', 'tercera (2)']);
  });

  it('corta los nombres de más de 31 letras, también si quedan iguales', () => {
    const nombres = nombresDeHoja(['Caballeros mayores de cuarenta años A', 'Caballeros mayores de cuarenta años B']);
    expect(nombres.every((n) => n.length <= 31)).toBe(true);
    expect(new Set(nombres).size).toBe(2);
  });
});
