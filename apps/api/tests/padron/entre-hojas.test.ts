import type { FilaExtraida } from '@setpoint/shared';
import { describe, expect, it } from 'vitest';
import { controlarEntreHojas } from '../../src/modules/padron/importacion/entre-hojas';

function fila(numero: number, nombre: string, apellido: string, coincideCon: number | null = null): FilaExtraida {
  return { fila: numero, nombre, apellido, casilleros: [], acumulado: null, coincideCon, confianza: coincideCon === null ? null : 'alta' };
}

describe('controlarEntreHojas', () => {
  it('sin jugadores repetidos entre hojas, no hay problemas', () => {
    const problemas = controlarEntreHojas([
      { id: 1, categoria: 'Segunda', archivoNombre: 'ranking-segunda.pdf', hoja: 'Segunda', propuesta: [fila(4, 'Ana', 'Ruiz')] },
      { id: 2, categoria: 'Tercera', archivoNombre: 'ranking-tercera.pdf', hoja: 'Tercera', propuesta: [fila(4, 'Bruno', 'Sosa')] },
    ]);
    expect(problemas.size).toBe(0);
  });

  it('el mismo jugador nuevo en dos hojas va a revisión en las dos, sin tildes ni mayúsculas', () => {
    const problemas = controlarEntreHojas([
      { id: 1, categoria: 'Segunda', archivoNombre: 'ranking-segunda.pdf', hoja: 'Segunda', propuesta: [fila(4, 'Martín', 'Sanhueza')] },
      { id: 2, categoria: 'Tercera', archivoNombre: 'ranking-tercera.pdf', hoja: 'Tercera', propuesta: [fila(7, 'MARTIN', 'SANHUEZA')] },
    ]);
    expect(problemas.get(1)).toEqual([{ fila: 4, detalle: 'Martín Sanhueza es 1.º en esta planilla de Segunda y 1.º en la de Tercera (ranking-tercera.pdf). Juega en una sola categoría: elegí en cuál queda, y en la otra no lo importes' }]);
    expect(problemas.get(2)).toEqual([{ fila: 7, detalle: 'MARTIN SANHUEZA es 1.º en esta planilla de Tercera y 1.º en la de Segunda (ranking-segunda.pdf). Juega en una sola categoría: elegí en cuál queda, y en la otra no lo importes' }]);
  });

  it('nombra a cada jugador por su posición en su hoja, no por su número de fila, y con el nombre de la planilla si lo hay', () => {
    const problemas = controlarEntreHojas([
      { id: 1, categoria: 'Segunda', archivoNombre: 'ranking-segunda.pdf', hoja: 'Segunda', propuesta: [fila(3, 'Ana', 'Ruiz'), fila(4, 'Martín', 'Sanhueza')], textos: { 4: 'SANHUEZA, Martín' } },
      { id: 2, categoria: 'Tercera', archivoNombre: 'ranking-tercera.pdf', hoja: 'Tercera', propuesta: [fila(5, 'Bruno', 'Sosa'), fila(6, 'Luis', 'Paz'), fila(32, 'Martin', 'Sanhueza')] },
    ]);
    expect(problemas.get(1)).toEqual([{ fila: 4, detalle: 'SANHUEZA, Martín es 2.º en esta planilla de Segunda y 3.º en la de Tercera (ranking-tercera.pdf). Juega en una sola categoría: elegí en cuál queda, y en la otra no lo importes' }]);
    expect(problemas.get(2)).toEqual([{ fila: 32, detalle: 'Martin Sanhueza es 3.º en esta planilla de Tercera y 2.º en la de Segunda (ranking-segunda.pdf). Juega en una sola categoría: elegí en cuál queda, y en la otra no lo importes' }]);
  });

  it('en la misma categoría no aplica la regla de una sola categoría: dice que está duplicado y en qué archivo', () => {
    const problemas = controlarEntreHojas([
      { id: 1, categoria: 'Tercera', archivoNombre: 'ranking-tercera.pdf', hoja: 'Tercera', propuesta: [fila(4, 'Martín', 'Sanhueza')] },
      { id: 2, categoria: 'Tercera', archivoNombre: '04-nombres-distintos.xlsx', hoja: 'Tercera', propuesta: [fila(9, 'Martín', 'Sanhueza')] },
    ]);
    expect(problemas.get(1)).toEqual([{ fila: 4, detalle: 'Martín Sanhueza aparece dos veces en Tercera: 1.º en este archivo y 1.º en 04-nombres-distintos.xlsx' }]);
    expect(problemas.get(2)).toEqual([{ fila: 9, detalle: 'Martín Sanhueza aparece dos veces en Tercera: 1.º en este archivo y 1.º en ranking-tercera.pdf' }]);
  });

  it('si las dos hojas son del mismo archivo, nombra la hoja y no el archivo', () => {
    const problemas = controlarEntreHojas([
      { id: 1, categoria: 'Tercera', archivoNombre: 'ranking.xlsx', hoja: 'Tercera A', propuesta: [fila(4, 'Ana', 'Ruiz'), fila(5, 'Martín', 'Sanhueza')] },
      { id: 2, categoria: 'Tercera', archivoNombre: 'ranking.xlsx', hoja: 'Tercera B', propuesta: [fila(4, 'Martín', 'Sanhueza')] },
    ]);
    expect(problemas.get(1)![0].detalle).toBe('Martín Sanhueza aparece dos veces en Tercera: 2.º en esta hoja y 1.º en la hoja Tercera B');
    expect(problemas.get(2)![0].detalle).toBe('Martín Sanhueza aparece dos veces en Tercera: 1.º en esta hoja y 2.º en la hoja Tercera A');
  });

  it('con más de dos apariciones las lista separadas por comas', () => {
    const problemas = controlarEntreHojas([
      { id: 1, categoria: 'Tercera', archivoNombre: 'a.pdf', hoja: '', propuesta: [fila(4, 'Martín', 'Sanhueza')] },
      { id: 2, categoria: 'Tercera', archivoNombre: 'b.pdf', hoja: '', propuesta: [fila(4, 'Martín', 'Sanhueza')] },
      { id: 3, categoria: 'Tercera', archivoNombre: 'c.pdf', hoja: '', propuesta: [fila(4, 'Martín', 'Sanhueza')] },
    ]);
    expect(problemas.get(1)![0].detalle).toBe('Martín Sanhueza aparece 3 veces en Tercera: 1.º en este archivo, 1.º en b.pdf, 1.º en c.pdf');
  });

  it('dos filas que coinciden con el mismo jugador del padrón son el mismo, aunque el nombre esté escrito distinto', () => {
    const problemas = controlarEntreHojas([
      { id: 1, categoria: 'Segunda', archivoNombre: 'ranking-segunda.pdf', hoja: 'Segunda', propuesta: [fila(4, 'J.', 'Painemil', 9)] },
      { id: 2, categoria: 'Tercera', archivoNombre: 'ranking-tercera.pdf', hoja: 'Tercera', propuesta: [fila(5, 'Juan', 'Painemil', 9)] },
    ]);
    expect([...problemas.keys()]).toEqual([1, 2]);
  });

  it('un nombre repetido dentro de la misma hoja no es asunto de este control', () => {
    const problemas = controlarEntreHojas([{ id: 1, categoria: 'Tercera', archivoNombre: 'ranking-tercera.pdf', hoja: 'Tercera', propuesta: [fila(4, 'Ana', 'Ruiz'), fila(5, 'Ana', 'Ruiz')] }]);
    expect(problemas.size).toBe(0);
  });
});
