import { describe, expect, it } from 'vitest';
import { calcularFormato, entranPorElPuestoSiguiente, hacenFaltaMejoresDelPuestoSiguiente, type DatosFormato } from '@setpoint/shared';

const polenta: DatosFormato = {
  cantidadGrupos: 8,
  jugadoresPorGrupo: 4,
  clasificanPorGrupo: 2,
  tieneComplementaria: true,
  completarCampeonato: false,
  plazoGruposDias: 21,
  plazoPorRondaDias: 7,
  fechaInicio: '2026-10-06',
};

describe('calcularFormato', () => {
  it('da los números de POLENTA de la pantalla de referencia', () => {
    const formato = calcularFormato(polenta);

    expect(formato).toMatchObject({
      partidosZona: 48,
      partidosCampeonato: 15,
      partidosComplementaria: 15,
      partidosTotal: 78,
      rondas: 4,
      duracionDias: 49,
      minimoPartidosPorJugador: 4,
      fechaFin: '2026-11-23',
    });
    expect(formato.cronograma).toEqual([
      { nombre: 'grupos', dias: 21, desde: '2026-10-06', hasta: '2026-10-26' },
      { nombre: 'octavos', dias: 7, desde: '2026-10-27', hasta: '2026-11-02' },
      { nombre: 'cuartos', dias: 7, desde: '2026-11-03', hasta: '2026-11-09' },
      { nombre: 'semis', dias: 7, desde: '2026-11-10', hasta: '2026-11-16' },
      { nombre: 'final', dias: 7, desde: '2026-11-17', hasta: '2026-11-23' },
    ]);
  });

  it('sin Complementaria, los que no clasifican juegan solo los 3 de zona', () => {
    const formato = calcularFormato({ ...polenta, tieneComplementaria: false });

    expect(formato).toMatchObject({
      jugadoresComplementaria: 0,
      partidosComplementaria: 0,
      partidosTotal: 63,
      rondas: 4,
      minimoPartidosPorJugador: 3,
    });
  });

  it('con 3 clasificados, Campeonato es más grande y marca las rondas', () => {
    const formato = calcularFormato({ ...polenta, clasificanPorGrupo: 3 });

    expect(formato).toMatchObject({
      jugadoresCampeonato: 24,
      jugadoresComplementaria: 8,
      partidosCampeonato: 23,
      partidosComplementaria: 7,
      rondas: 5,
      duracionDias: 56,
    });
    expect(formato.cronograma.map((i) => i.nombre)).toEqual([
      'grupos',
      'dieciseisavos',
      'octavos',
      'cuartos',
      'semis',
      'final',
    ]);
  });

  it('con un cuadro que no es potencia de 2 hay byes, pero sigue siendo n − 1 partidos', () => {
    const formato = calcularFormato({ ...polenta, cantidadGrupos: 6 });

    expect(formato).toMatchObject({
      jugadoresCampeonato: 12,
      partidosZona: 36,
      partidosCampeonato: 11,
      partidosComplementaria: 11,
      partidosTotal: 58,
      rondas: 4,
    });
  });

  it('sin fecha de inicio da los días pero no las fechas', () => {
    const formato = calcularFormato({ ...polenta, fechaInicio: null });

    expect(formato.duracionDias).toBe(49);
    expect(formato.fechaFin).toBeNull();
    expect(formato.cronograma[0]).toEqual({ nombre: 'grupos', dias: 21, desde: null, hasta: null });
  });

  it('con un solo grupo y un clasificado no hay cuadro: el campeón sale de la zona', () => {
    const formato = calcularFormato({ ...polenta, cantidadGrupos: 1, clasificanPorGrupo: 1, tieneComplementaria: false });

    expect(formato).toMatchObject({ partidosTotal: 6, rondas: 0, duracionDias: 21, minimoPartidosPorJugador: 3 });
    expect(formato.cronograma).toHaveLength(1);
  });
});

describe('zonas de otro tamaño (decisión 180)', () => {
  it('con zonas de 3, 3 partidos por zona y un solo clasificado por zona al consuelo', () => {
    expect(calcularFormato({ ...polenta, jugadoresPorGrupo: 3 })).toMatchObject({
      partidosZona: 8 * 3,
      jugadoresCampeonato: 16,
      jugadoresComplementaria: 8,
      partidosCampeonato: 15,
      partidosComplementaria: 7,
      partidosTotal: 24 + 15 + 7,
      minimoPartidosPorJugador: 3,
    });
  });

  it('con zonas de 5, 10 partidos por zona y 3 de cada una al consuelo', () => {
    expect(calcularFormato({ ...polenta, jugadoresPorGrupo: 5 })).toMatchObject({
      partidosZona: 8 * 10,
      jugadoresCampeonato: 16,
      jugadoresComplementaria: 24,
      partidosCampeonato: 15,
      partidosComplementaria: 23,
      partidosTotal: 80 + 15 + 23,
      minimoPartidosPorJugador: 5,
    });
  });

  it('con zonas de 5 y 7 zonas, completar el Campeonato manda al consuelo a los que no entran', () => {
    expect(calcularFormato({ ...polenta, jugadoresPorGrupo: 5, cantidadGrupos: 7, completarCampeonato: true })).toMatchObject({
      jugadoresCampeonato: 16,
      jugadoresComplementaria: 7 * 3 - 2,
    });
  });
});

describe('completarCampeonato', () => {
  const siete = { ...polenta, cantidadGrupos: 7 };

  it('apagado, con 7 zonas el Campeonato queda de 14 y el cuadro se completa con byes', () => {
    expect(calcularFormato(siete)).toMatchObject({
      jugadoresCampeonato: 14,
      jugadoresComplementaria: 14,
      partidosCampeonato: 13,
      rondas: 4,
    });
  });

  it('encendido, con 7 zonas entran 2 terceros: Campeonato de 16 y consuelo de 12', () => {
    const formato = calcularFormato({ ...siete, completarCampeonato: true });
    expect(formato).toMatchObject({
      jugadoresCampeonato: 16,
      jugadoresComplementaria: 12,
      partidosCampeonato: 15,
      partidosComplementaria: 11,
      partidosTotal: 7 * 6 + 15 + 11,
      rondas: 4,
    });
  });

  it('encendido, si los clasificados ya son potencia de 2 no cambia nada', () => {
    expect(calcularFormato({ ...polenta, completarCampeonato: true })).toEqual(calcularFormato(polenta));
  });

  it('encendido sin consuelo, el Campeonato se completa igual', () => {
    expect(calcularFormato({ ...siete, completarCampeonato: true, tieneComplementaria: false })).toMatchObject({
      jugadoresCampeonato: 16,
      jugadoresComplementaria: 0,
    });
  });

  it('con 5 zonas los terceros no alcanzan: entran los 5 y queda un bye', () => {
    expect(calcularFormato({ ...polenta, cantidadGrupos: 5, completarCampeonato: true })).toMatchObject({
      jugadoresCampeonato: 15,
      jugadoresComplementaria: 5,
    });
  });

  it('dice cuántos entran por el puesto siguiente y cuándo hace falta el interruptor', () => {
    expect(entranPorElPuestoSiguiente(14, 7)).toBe(2);
    expect(entranPorElPuestoSiguiente(16, 8)).toBe(0);
    expect(entranPorElPuestoSiguiente(10, 5)).toBe(5);
    expect(entranPorElPuestoSiguiente(1, 1)).toBe(0);
    expect(hacenFaltaMejoresDelPuestoSiguiente(7, 2, 4)).toBe(true);
    expect(hacenFaltaMejoresDelPuestoSiguiente(8, 2, 4)).toBe(false);
    // Con zonas de 3, pasar los 3 no deja a nadie en la zona: no hay puesto siguiente.
    expect(hacenFaltaMejoresDelPuestoSiguiente(7, 3, 3)).toBe(false);
    expect(hacenFaltaMejoresDelPuestoSiguiente(7, 4, 5)).toBe(true);
  });
});
