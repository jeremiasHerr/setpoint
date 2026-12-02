import { EstadoTorneo } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import {
  compararTorneos,
  esNuevo,
  faseDelTorneo,
  inscripcionQueCuenta,
  momentoDelTorneo,
  vaEnLaLista,
} from '../../src/modules/jugador/mis-torneos';

describe('momento del torneo en Tus torneos', () => {
  it('el borrador y el cancelado no aparecen', () => {
    expect(momentoDelTorneo(EstadoTorneo.BORRADOR, false)).toBeNull();
    expect(momentoDelTorneo(EstadoTorneo.CANCELADO, false)).toBeNull();
  });

  it('con las zonas sin confirmar, está por sortearse', () => {
    expect(momentoDelTorneo(EstadoTorneo.ZONAS_GENERADAS, false)).toBe('por_sortear');
    expect(momentoDelTorneo(EstadoTorneo.ZONAS_GENERADAS, true)).toBe('en_juego');
  });

  it('en juego dice si se juegan las zonas o los cuadros', () => {
    expect(faseDelTorneo(EstadoTorneo.GRUPOS_EN_CURSO, 'en_juego')).toBe('zonas');
    expect(faseDelTorneo(EstadoTorneo.ELIMINATORIAS, 'en_juego')).toBe('cuadros');
    expect(faseDelTorneo(EstadoTorneo.PUBLICADO, 'inscripcion')).toBeNull();
  });
});

describe('qué torneos van en la lista', () => {
  it('una inscripción vencida o cancelada es como no haberse anotado', () => {
    expect(inscripcionQueCuenta('vencida')).toBeNull();
    expect(inscripcionQueCuenta('cancelada')).toBeNull();
    expect(inscripcionQueCuenta('lista_terminada')).toBeNull();
    expect(inscripcionQueCuenta('en_lista_espera')).toBe('en_lista_espera');
  });

  it('con la inscripción abierta, va si se anotó o si se puede anotar', () => {
    expect(vaEnLaLista('inscripcion', null, true)).toBe(true);
    expect(vaEnLaLista('inscripcion', null, false)).toBe(false);
    expect(vaEnLaLista('inscripcion', 'reservando', false)).toBe(true);
  });

  it('cerrada la inscripción, solo si pagó', () => {
    expect(vaEnLaLista('en_juego', 'pagada', true)).toBe(true);
    expect(vaEnLaLista('en_juego', null, true)).toBe(false);
    expect(vaEnLaLista('terminado', 'en_lista_espera', true)).toBe(false);
  });

  it('nuevo: abierto, sin anotarse y de esta semana', () => {
    const ahora = new Date('2026-12-02T12:00:00Z');
    expect(esNuevo('inscripcion', null, new Date('2026-11-30T12:00:00Z'), ahora)).toBe(true);
    expect(esNuevo('inscripcion', null, new Date('2026-11-20T12:00:00Z'), ahora)).toBe(false);
    expect(esNuevo('inscripcion', 'pagada', new Date('2026-11-30T12:00:00Z'), ahora)).toBe(false);
  });

  it('en juego primero, después la inscripción, lo que falta sortear y lo terminado', () => {
    const torneos = [
      { id: 1, momento: 'terminado' as const },
      { id: 2, momento: 'inscripcion' as const },
      { id: 3, momento: 'en_juego' as const },
      { id: 4, momento: 'en_juego' as const },
      { id: 5, momento: 'por_sortear' as const },
    ];
    expect(torneos.sort(compararTorneos).map((t) => t.id)).toEqual([4, 3, 2, 5, 1]);
  });
});
