import { describe, expect, it } from 'vitest';
import { auditar, numerosDeFila } from '../../src/modules/padron/importacion/auditar';
import type { FilaPlanilla } from '../../src/modules/padron/importacion/leer-planilla';
import type { RespuestaImportacion } from '../../src/modules/padron/importacion/schema-respuesta';

type Jugador = RespuestaImportacion['jugadores'][number];

// Planilla chica con la forma de la de POLENTA: título, encabezado, jugadores y una fila de totales.
const FILAS: FilaPlanilla[] = [
  { fila: 1, celdas: ['Ranking Tercera', null, null, null] },
  { fila: 3, celdas: ['Jugador', 'Prim 25', 'Ver 26', 'Total'] },
  { fila: 4, celdas: ['SANHUEZA, Martín', 10, 15, 25] },
  { fila: 5, celdas: ['Diego Antileo', '15', null, '15'] },
  { fila: 6, celdas: ['J. Painemil', '7,5', 50, '57,5'] },
  { fila: 7, celdas: ['Roa Pablo', 0, 25, 25] },
  { fila: 8, celdas: ['Total', 32.5, 90, 122.5] },
];

const PADRON = [1, 2, 3];

function jugador(fila: number, puntos: [number, number], acumulado: number | null, coincideCon: number | null): Jugador {
  return {
    fila,
    nombre: 'Nombre',
    apellido: 'Apellido',
    casilleros: [
      { etapa: 'Primavera', anio: 2025, puntos: puntos[0] },
      { etapa: 'Verano', anio: 2026, puntos: puntos[1] },
    ],
    acumulado,
    coincideCon,
    confianza: coincideCon === null ? null : 'alta',
  };
}

const CORRECTOS = [
  jugador(4, [10, 15], 25, 1),
  jugador(5, [15, 0], 15, 2),
  jugador(6, [7.5, 50], 57.5, 3),
  jugador(7, [0, 25], 25, null),
];

function respuesta(jugadores: Jugador[], esPlanillaDeJugadores = true): RespuestaImportacion {
  return {
    esPlanillaDeJugadores,
    motivo: esPlanillaDeJugadores ? null : 'Es otra cosa',
    categoria: esPlanillaDeJugadores ? 'Tercera' : null,
    etapas: ['Primavera', 'Verano'],
    jugadores,
  };
}

describe('numerosDeFila', () => {
  it('toma números y textos numéricos, con coma decimal', () => {
    expect(numerosDeFila(['Ana', 10, '15', '7,5', null, '1.5', 'x10'])).toEqual([10, 15, 7.5, 1.5]);
  });
});

describe('auditar', () => {
  it('no encuentra problemas en una respuesta correcta', () => {
    expect(auditar(respuesta(CORRECTOS), FILAS, PADRON)).toEqual({ globales: [], porFila: [] });
  });

  it('acepta un 0 cuando la fila tiene una celda vacía', () => {
    const { porFila } = auditar(respuesta(CORRECTOS), FILAS, PADRON);
    expect(porFila.filter((p) => p.fila === 5)).toEqual([]);
  });

  it('rechaza un 0 si la fila no tiene celdas vacías ni ceros', () => {
    const { porFila } = auditar(respuesta([jugador(4, [10, 0], null, 1), ...CORRECTOS.slice(1)]), FILAS, PADRON);
    expect(porFila).toEqual([{ fila: 4, detalle: 'SANHUEZA, Martín (1.º): el 0 de Verano 2026 no está en la planilla' }]);
  });

  // Decisión 141: en un texto pegado la celda vacía no deja rastro.
  it('manda a revisión una línea con menos números que casilleros y acumulado, sin culpar al 0', () => {
    const texto: FilaPlanilla[] = [...FILAS.slice(0, 2), { fila: 4, celdas: ['SANHUEZA, Martín', 10, 10] }, ...FILAS.slice(3)];
    const { porFila } = auditar(respuesta([jugador(4, [10, 0], 10, 1), ...CORRECTOS.slice(1)]), texto, PADRON);
    expect(porFila).toEqual([
      { fila: 4, detalle: 'SANHUEZA, Martín (1.º): la línea tiene 2 números para 3 lugares: revisá en qué torneo va cada uno' },
    ]);
  });

  it('acepta una línea de texto con todos sus números', () => {
    const texto: FilaPlanilla[] = [...FILAS.slice(0, 2), { fila: 4, celdas: ['SANHUEZA, Martín', 10, 15, 25] }, ...FILAS.slice(3)];
    const { porFila } = auditar(respuesta(CORRECTOS), texto, PADRON);
    expect(porFila).toEqual([]);
  });

  it('con menos números, sigue rechazando un número que no está en la línea', () => {
    const texto: FilaPlanilla[] = [...FILAS.slice(0, 2), { fila: 4, celdas: ['SANHUEZA, Martín', 10, 10] }, ...FILAS.slice(3)];
    const { porFila } = auditar(respuesta([jugador(4, [10, 5], 15, 1), ...CORRECTOS.slice(1)]), texto, PADRON);
    expect(porFila.map((p) => p.detalle)).toContain('SANHUEZA, Martín (1.º): el 5 de Verano 2026 no está en la planilla');
  });

  it('marca un número inventado', () => {
    const { porFila } = auditar(respuesta([jugador(4, [10, 45], null, 1), ...CORRECTOS.slice(1)]), FILAS, PADRON);
    expect(porFila).toEqual([{ fila: 4, detalle: 'SANHUEZA, Martín (1.º): el 45 de Verano 2026 no está en la planilla' }]);
  });

  it('marca un acumulado que no da la suma de los casilleros', () => {
    const { porFila } = auditar(respuesta([jugador(4, [10, 10], 25, 1), ...CORRECTOS.slice(1)]), FILAS, PADRON);
    expect(porFila).toEqual([{ fila: 4, detalle: 'SANHUEZA, Martín (1.º): el acumulado es 25 pero los casilleros suman 20' }]);
  });

  it('marca un acumulado que no está en la fila', () => {
    const { porFila } = auditar(respuesta([jugador(4, [10, 15], 30, 1), ...CORRECTOS.slice(1)]), FILAS, PADRON);
    expect(porFila).toEqual([{ fila: 4, detalle: 'SANHUEZA, Martín (1.º): el acumulado 30 no está en la planilla' }]);
  });

  it('marca una fila que no existe en la planilla', () => {
    const { porFila } = auditar(respuesta([...CORRECTOS, jugador(40, [10, 15], 25, null)]), FILAS, PADRON);
    expect(porFila).toEqual([{ fila: 40, detalle: '5.º de la planilla: no existe en la planilla' }]);
  });

  it('en un PDF o un texto, donde la fila cuenta renglones, nombra al jugador por su posición y no por su fila', () => {
    // El título y los encabezados ocupan los primeros renglones: el primer jugador es el 4 y es el 1.º de la tabla.
    const { porFila } = auditar(respuesta([jugador(4, [10, 15], 99, 1), jugador(5, [15, 0], 15, 2)]), FILAS, PADRON);
    expect(porFila).toEqual([{ fila: 4, detalle: 'SANHUEZA, Martín (1.º): el acumulado 99 no está en la planilla' }]);
    expect(porFila[0].detalle).not.toMatch(/fila/i);
  });

  it('sin nombre en la planilla, nombra la posición sola', () => {
    const sinNombre: FilaPlanilla[] = [{ fila: 9, celdas: [null, 10, 15, 25] }];
    const { porFila } = auditar(respuesta([jugador(9, [10, 15], 99, null)]), sinNombre, PADRON);
    expect(porFila).toEqual([{ fila: 9, detalle: '1.º de la planilla: el acumulado 99 no está en la planilla' }]);
  });

  it('marca una fila repetida', () => {
    const { porFila } = auditar(respuesta([...CORRECTOS, CORRECTOS[0]]), FILAS, PADRON);
    expect(porFila).toEqual([{ fila: 4, detalle: 'SANHUEZA, Martín (1.º): aparece más de una vez' }]);
  });

  it('marca un id que no está en el padrón', () => {
    const { porFila } = auditar(respuesta([jugador(4, [10, 15], 25, 99), ...CORRECTOS.slice(1)]), FILAS, PADRON);
    expect(porFila).toEqual([{ fila: 4, detalle: 'SANHUEZA, Martín (1.º): el id 99 no está en el padrón' }]);
  });

  it('da un problema global si faltan jugadores', () => {
    const { globales } = auditar(respuesta(CORRECTOS.slice(0, 1)), FILAS, PADRON);
    expect(globales).toEqual([
      { fila: null, detalle: 'Devolviste 1 jugadores, pero la planilla tiene 5 filas con puntos. Faltan jugadores' },
    ]);
  });

  it('da un problema global si dice que no es de jugadores pero devuelve jugadores', () => {
    const { globales } = auditar(respuesta(CORRECTOS, false), FILAS, PADRON);
    expect(globales).toHaveLength(1);
    expect(globales[0].fila).toBeNull();
  });

  it('no exige jugadores en una planilla que no es de jugadores', () => {
    expect(auditar(respuesta([], false), FILAS, PADRON)).toEqual({ globales: [], porFila: [] });
  });

  // Las etapas son texto en el schema: la auditoría controla que sean las de la lista (decisión 011).
  describe('etapas', () => {
    it('da un problema global si un casillero usa una etapa que no está en la lista', () => {
      const conOtra = { ...CORRECTOS[0], casilleros: [...CORRECTOS[0].casilleros, { etapa: 'Otoño', anio: 2026, puntos: 0 }] };
      const { globales } = auditar(respuesta([conOtra, ...CORRECTOS.slice(1)]), FILAS, PADRON);
      expect(globales.map((p) => p.detalle)).toEqual(['Los casilleros usan etapas que no están en la lista de etapas: Otoño']);
    });

    it('da un problema global si la lista repite una etapa', () => {
      const repetida = { ...respuesta(CORRECTOS), etapas: ['Primavera', 'Verano', 'Primavera'] };
      expect(auditar(repetida, FILAS, PADRON).globales.map((p) => p.detalle)).toEqual(['La lista de etapas tiene nombres repetidos']);
    });

    it('marca la fila a la que le falta el casillero de una etapa', () => {
      const sinVerano = { ...CORRECTOS[3], casilleros: CORRECTOS[3].casilleros.filter((c) => c.etapa !== 'Verano') };
      const { globales, porFila } = auditar(respuesta([...CORRECTOS.slice(0, 3), sinVerano]), FILAS, PADRON);
      expect(globales).toEqual([]);
      // Sin ese casillero, además, el acumulado deja de cerrar.
      expect(porFila).toContainEqual({ fila: 7, detalle: 'Roa Pablo (4.º): no tiene casillero de Verano' });
    });
  });
});
