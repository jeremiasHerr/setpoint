import type { FilaDeRanking, RankingPublico } from '@setpoint/shared';
import { describe, expect, it } from 'vitest';
import { armarExcel } from '../../src/lib/excel';
import { leerHojas } from '../../src/modules/padron/importacion/leer-planilla';
import { hojasDelRanking } from '../../src/modules/ranking/excel-del-ranking';

const fila = (puesto: number, apellido: string, casilleros: FilaDeRanking['casilleros']): FilaDeRanking => ({
  jugadorId: puesto,
  puesto,
  nombre: 'Ana',
  apellido,
  puntos: casilleros.reduce((total, c) => total + c.puntos, 0),
  casilleros,
});

const ranking = (filas: FilaDeRanking[]): RankingPublico => ({
  organizacion: 'Circuito',
  usaRanking: true,
  torneosDelCalendario: [
    { id: 1, nombre: 'Primavera' },
    { id: 2, nombre: 'Verano' },
    { id: 3, nombre: 'Otoño' },
  ],
  categorias: [{ id: 1, nombre: 'Tercera', filas, enJuego: null, inscripcionAbierta: null }],
});

describe('hojasDelRanking', () => {
  it('arma una columna por torneo del calendario con su año, también la del que todavía no se jugó', () => {
    const [hoja] = hojasDelRanking(
      ranking([
        fila(1, 'Paz', [{ etapaId: 1, puntos: 75, anio: 2025 }, { etapaId: 2, puntos: 15, anio: 2026 }]),
        fila(2, 'Roa', [{ etapaId: 1, puntos: 10, anio: 2025 }]),
      ]),
    );
    expect(hoja).toEqual({
      nombre: 'Tercera',
      encabezado: ['Puesto', 'Apellido', 'Nombre', 'Primavera 25', 'Verano 26', 'Otoño', 'Total'],
      filas: [
        [1, 'Paz', 'Ana', 75, 15, null, 90],
        [2, 'Roa', 'Ana', 10, null, null, 10],
      ],
    });
  });

  it('separa en dos columnas los puntos de dos años del mismo torneo', () => {
    const [hoja] = hojasDelRanking(
      ranking([
        fila(1, 'Paz', [{ etapaId: 1, puntos: 75, anio: 2026 }]),
        fila(2, 'Roa', [{ etapaId: 1, puntos: 10, anio: 2025 }]),
      ]),
    );
    expect(hoja.encabezado.slice(3, 5)).toEqual(['Primavera 25', 'Primavera 26']);
    expect(hoja.filas.map((f) => f.slice(3, 5))).toEqual([
      [null, 75],
      [10, null],
    ]);
  });

  // Lo que se baja se puede volver a subir: el lector de la importación encuentra las mismas celdas.
  it('se lee con el lector de la importación', () => {
    const hojas = hojasDelRanking(ranking([fila(1, 'Paz', [{ etapaId: 1, puntos: 75, anio: 2025 }])]));
    const [leida] = leerHojas(armarExcel(hojas));
    expect(leida.nombre).toBe('Tercera');
    expect(leida.filas.map((f) => f.celdas)).toEqual([hojas[0].encabezado, hojas[0].filas[0]]);
  });
});
