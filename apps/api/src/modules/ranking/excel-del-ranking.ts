import type { RankingPublico } from '@setpoint/shared';
import type { HojaDeExcel } from '../../lib/excel';

// El ranking como la planilla que el circuito ya sabe leer (decisión 225): una hoja por categoría y una
// columna por torneo del calendario, con su año. Lógica pura, sobre lo mismo que muestra el ranking público.

type Columna = { etapaId: number; anio: number | null; titulo: string };

const dosCifras = (anio: number) => String(anio % 100).padStart(2, '0');

export function hojasDelRanking({ torneosDelCalendario, categorias }: RankingPublico): HojaDeExcel[] {
  return categorias.map(({ nombre, filas }) => {
    // Quien no jugó la última edición conserva el casillero de la anterior: si en un torneo hay puntos de
    // dos años, va una columna por año. En una sola no se sabría de cuál es cada número.
    const columnas = torneosDelCalendario.flatMap((torneo): Columna[] => {
      const anios = [
        ...new Set(filas.flatMap((f) => f.casilleros.filter((c) => c.etapaId === torneo.id).map((c) => c.anio))),
      ].sort((a, b) => a - b);
      if (anios.length === 0) return [{ etapaId: torneo.id, anio: null, titulo: torneo.nombre }];
      return anios.map((anio) => ({ etapaId: torneo.id, anio, titulo: `${torneo.nombre} ${dosCifras(anio)}` }));
    });

    return {
      nombre,
      encabezado: ['Puesto', 'Apellido', 'Nombre', ...columnas.map((c) => c.titulo), 'Total'],
      filas: filas.map((fila) => [
        fila.puesto,
        fila.apellido,
        fila.nombre,
        ...columnas.map(({ etapaId, anio }) => fila.casilleros.find((c) => c.etapaId === etapaId && c.anio === anio)?.puntos ?? null),
        fila.puntos,
      ]),
    };
  });
}
