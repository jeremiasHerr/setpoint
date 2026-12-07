import { MotivoMovimiento } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { casillerosDelJugador, type MovimientoDeCasillero } from '../../src/modules/jugadores/casilleros';
import { puntosVigentes } from '../../src/modules/ranking/ranking';

let proximoId = 1;

const PRIMAVERA = { id: 1, nombre: 'Primavera' };
const VERANO = { id: 2, nombre: 'Verano' };
const ETAPAS = [PRIMAVERA, VERANO];

function movimiento(
  jugadorId: number,
  etapaId: number,
  puntos: number,
  motivo: MotivoMovimiento,
  fecha: string,
  extra: Partial<MovimientoDeCasillero> = {},
): MovimientoDeCasillero {
  return { id: proximoId++, jugadorId, etapaId, puntos, fecha: new Date(fecha), motivo, importacionId: null, detalle: null, ...extra };
}

const importado = (jugadorId: number, etapaId: number, puntos: number, fecha = '2025-01-01') =>
  movimiento(jugadorId, etapaId, puntos, MotivoMovimiento.IMPORTACION_INICIAL, fecha, { importacionId: 7 });

const deTorneo = (jugadorId: number, etapaId: number, puntos: number, fecha = '2026-10-20') =>
  movimiento(jugadorId, etapaId, puntos, MotivoMovimiento.RESULTADO_TORNEO, fecha, { detalle: 'Primavera 2026 · Tercera' });

describe('casillerosDelJugador', () => {
  it('un casillero de la planilla se corrige con su fecha y su importación', () => {
    const [primavera] = casillerosDelJugador(1, ETAPAS, [importado(1, PRIMAVERA.id, 15)]);

    expect(primavera).toMatchObject({ etapa: 'Primavera', anio: 2025, puntos: 15, origen: 'planilla', corregible: true });
    expect(primavera.correccion).toEqual({ fecha: new Date('2025-01-01'), importacionId: 7 });
  });

  it('uno corregido a mano dice lo que tenía antes, y se puede volver a corregir', () => {
    const original = importado(1, PRIMAVERA.id, 15);
    const correccion = movimiento(1, PRIMAVERA.id, 25, MotivoMovimiento.AJUSTE_MANUAL, '2025-01-01', { importacionId: 7 });

    const [primavera] = casillerosDelJugador(1, ETAPAS, [original, correccion]);

    expect(primavera).toMatchObject({ puntos: 25, origen: 'a_mano', antes: 15, anio: 2025, corregible: true });
  });

  it('la corrección le gana el casillero al importado aunque tenga la misma fecha', () => {
    const original = importado(1, PRIMAVERA.id, 15);
    const correccion = movimiento(1, PRIMAVERA.id, 25, MotivoMovimiento.AJUSTE_MANUAL, '2025-01-01');

    expect(puntosVigentes([original, correccion]).get(1)).toBe(25);
  });

  it('el próximo torneo del mismo calendario reemplaza a la corrección', () => {
    const movimientos = [
      importado(1, PRIMAVERA.id, 15),
      movimiento(1, PRIMAVERA.id, 25, MotivoMovimiento.AJUSTE_MANUAL, '2025-01-01'),
      deTorneo(1, PRIMAVERA.id, 50),
    ];

    expect(puntosVigentes(movimientos).get(1)).toBe(50);
    expect(casillerosDelJugador(1, ETAPAS, movimientos)[0]).toMatchObject({ origen: 'torneo', corregible: false });
  });

  it('el de un torneo jugado en Setpoint no se corrige: dice de qué torneo salió', () => {
    const [primavera] = casillerosDelJugador(1, ETAPAS, [deTorneo(1, PRIMAVERA.id, 50)]);

    expect(primavera).toMatchObject({ puntos: 50, origen: 'torneo', torneo: 'Primavera 2026 · Tercera', corregible: false });
    expect(primavera.correccion).toBeNull();
  });

  it('un vacío es de la misma edición que el de los demás, sin importación', () => {
    const casilleros = casillerosDelJugador(1, ETAPAS, [importado(2, VERANO.id, 10, '2026-01-01')]);
    const verano = casilleros.find((c) => c.etapaId === VERANO.id)!;

    expect(verano).toMatchObject({ puntos: null, origen: 'vacio', anio: 2026, corregible: true });
    expect(verano.correccion).toEqual({ fecha: new Date('2026-01-01'), importacionId: null });
  });

  it('un vacío de una edición jugada en Setpoint no se corrige: no la jugó', () => {
    const [primavera] = casillerosDelJugador(1, ETAPAS, [deTorneo(2, PRIMAVERA.id, 100)]);

    expect(primavera).toMatchObject({ puntos: null, origen: 'vacio', torneo: 'Primavera 2026 · Tercera', corregible: false });
  });

  it('si nadie tiene puntos en ese calendario, el vacío es del año de la planilla', () => {
    const casilleros = casillerosDelJugador(1, ETAPAS, [importado(2, PRIMAVERA.id, 10, '2025-01-01')], new Date('2026-12-07'));
    const verano = casilleros.find((c) => c.etapaId === VERANO.id)!;

    expect(verano).toMatchObject({ anio: 2025, corregible: true });
    expect(verano.correccion?.fecha).toEqual(new Date('2025-01-01'));
  });

  it('sin planilla ni torneos, el vacío es del año en curso', () => {
    const [primavera] = casillerosDelJugador(1, ETAPAS, [], new Date('2026-12-07'));

    expect(primavera).toMatchObject({ anio: 2026, corregible: true });
  });

  it('va en el orden del calendario', () => {
    expect(casillerosDelJugador(1, [VERANO, PRIMAVERA], []).map((c) => c.etapa)).toEqual(['Verano', 'Primavera']);
  });
});
