import { describe, expect, it } from 'vitest';
import { rankingDelTorneo, type DatosDelRanking } from '../../src/modules/competencia/terminado';

// El ranking de un torneo terminado (decisión 222). El torneo 10 es el que se mira; antes de él,
// Vera iba primera y Bravo segundo, y con él se dan vuelta.

const fecha = (dia: string) => new Date(`${dia}T12:00:00.000Z`);
const jugador = (id: number, apellido: string) => ({ id, nombre: 'Jugador', apellido });
const movimiento = (id: number, jugadorId: number, etapaId: number, puntos: number, torneoId: number | null, dia: string) => ({
  id,
  jugadorId,
  etapaId,
  puntos,
  torneoId,
  fecha: fecha(dia),
});

const datos = (cambios: Partial<DatosDelRanking> = {}): DatosDelRanking => ({
  usaRanking: true,
  categoriaSuelta: false,
  torneo: { id: 10, etapaId: 1, cerrado: true, cerradoEn: fecha('2026-12-13') },
  jugadores: [jugador(1, 'Vera'), jugador(2, 'Bravo'), jugador(3, 'Ojeda')],
  movimientos: [
    movimiento(1, 1, 2, 50, null, '2026-03-01'),
    movimiento(2, 2, 2, 20, null, '2026-03-01'),
    movimiento(3, 1, 1, 10, 10, '2026-12-13'),
    movimiento(4, 2, 1, 100, 10, '2026-12-13'),
  ],
  otrosCerrados: [],
  ...cambios,
});

const filas = (d: DatosDelRanking) => rankingDelTorneo(d)!.filas.map((f) => [f.apellido, f.puesto, f.puntos, f.puestoAntes]);

describe('rankingDelTorneo', () => {
  it('sin ranking o en un torneo suelto no hay ranking', () => {
    expect(rankingDelTorneo(datos({ usaRanking: false }))).toBeNull();
    expect(rankingDelTorneo(datos({ categoriaSuelta: true }))).toBeNull();
  });

  it('el último que se cerró trae el puesto de antes, con las filas como el ranking público', () => {
    expect(rankingDelTorneo(datos())).toMatchObject({ caso: 'con_cambios', huboOtrosDespues: false });
    expect(filas(datos())).toEqual([
      ['Bravo', 1, 120, 2],
      ['Vera', 2, 60, 1],
      ['Ojeda', 3, 0, 3],
    ]);
  });

  it('los empatados comparten puesto y van por apellido', () => {
    expect(filas(datos({ movimientos: [] })).map(([apellido, puesto]) => [apellido, puesto])).toEqual([
      ['Bravo', 1],
      ['Ojeda', 1],
      ['Vera', 1],
    ]);
  });

  it('sin torneo del calendario no suma, esté cerrado o no, y no lleva flechas', () => {
    for (const cerrado of [true, false]) {
      const ranking = rankingDelTorneo(datos({ torneo: { id: 10, etapaId: null, cerrado, cerradoEn: null } }))!;
      expect(ranking.caso).toBe('no_suma');
      expect(ranking.filas.every((f) => f.puestoAntes === null)).toBe(true);
    }
  });

  it('si da puntos y no está cerrado, falta cerrarlo', () => {
    const d = datos({ torneo: { id: 10, etapaId: 1, cerrado: false, cerradoEn: null } });
    expect(rankingDelTorneo(d)!.caso).toBe('sin_cerrar');
    expect(rankingDelTorneo(d)!.filas.every((f) => f.puestoAntes === null)).toBe(true);
  });

  it('si después se cerró otro, es el ranking de hoy', () => {
    const d = datos({ otrosCerrados: [{ cerradoEn: fecha('2026-12-20') }] });
    expect(rankingDelTorneo(d)).toMatchObject({ caso: 'de_hoy', huboOtrosDespues: true });
    expect(rankingDelTorneo(d)!.filas.every((f) => f.puestoAntes === null)).toBe(true);
  });

  it('uno cerrado antes, o sin fecha de cierre, no le saca las flechas', () => {
    const d = datos({ otrosCerrados: [{ cerradoEn: fecha('2026-09-01') }, { cerradoEn: null }] });
    expect(rankingDelTorneo(d)!.caso).toBe('con_cambios');
  });

  it('un torneo sin fecha de cierre cuenta como el más viejo', () => {
    const d = datos({
      torneo: { id: 10, etapaId: 1, cerrado: true, cerradoEn: null },
      otrosCerrados: [{ cerradoEn: fecha('2026-01-01') }],
    });
    expect(rankingDelTorneo(d)!.caso).toBe('de_hoy');
  });

  it('si no dejó movimientos, porque el ranking se encendió después, es el de hoy', () => {
    const d = datos({ movimientos: [movimiento(1, 1, 2, 50, null, '2026-03-01')] });
    expect(rankingDelTorneo(d)).toMatchObject({ caso: 'de_hoy', huboOtrosDespues: false });
  });
});
