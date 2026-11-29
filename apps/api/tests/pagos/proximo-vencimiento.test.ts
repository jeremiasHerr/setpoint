import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

// El temporizador del vencimiento de reservas (decisión 163). El módulo guarda la próxima vuelta en
// memoria, así que cada test lo importa de nuevo.

const AHORA = new Date('2026-11-29T18:00:00Z');
const minutos = (n: number) => n * 60_000;
const en = (ms: number) => new Date(AHORA.getTime() + ms);

let modulo: typeof import('../../src/modules/pagos/proximo-vencimiento');
let vuelta: Mock<() => void>;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(AHORA);
  vi.resetModules();
  modulo = await import('../../src/modules/pagos/proximo-vencimiento');
  vuelta = vi.fn<() => void>();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('próximo vencimiento de reservas', () => {
  it('sin la tarea de la API registrada, no programa nada', () => {
    modulo.venceUnaReserva(en(minutos(15)));
    expect(vi.getTimerCount()).toBe(0);
  });

  it('corre un segundo después de que vence la reserva, y una sola vez', () => {
    modulo.alVencerUnaReserva(vuelta);
    modulo.venceUnaReserva(en(minutos(15)));

    vi.advanceTimersByTime(minutos(15));
    expect(vuelta).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1000);
    expect(vuelta).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(minutos(60));
    expect(vuelta).toHaveBeenCalledTimes(1);
  });

  it('una reserva que vence antes adelanta la vuelta', () => {
    modulo.alVencerUnaReserva(vuelta);
    modulo.venceUnaReserva(en(minutos(15)));
    modulo.venceUnaReserva(en(minutos(5)));

    vi.advanceTimersByTime(minutos(5) + 1000);
    expect(vuelta).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('una reserva que vence después no la cambia: la encuentra la vuelta anterior', () => {
    modulo.alVencerUnaReserva(vuelta);
    modulo.venceUnaReserva(en(minutos(15)));
    modulo.venceUnaReserva(en(minutos(24 * 60)));

    vi.advanceTimersByTime(minutos(15) + 1000);
    expect(vuelta).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('después de una vuelta, la reserva siguiente vuelve a programar', () => {
    modulo.alVencerUnaReserva(vuelta);
    modulo.venceUnaReserva(en(minutos(15)));
    vi.advanceTimersByTime(minutos(15) + 1000);

    modulo.venceUnaReserva(en(minutos(30)));
    vi.advanceTimersByTime(minutos(15));
    expect(vuelta).toHaveBeenCalledTimes(2);
  });

  it('una reserva ya vencida corre enseguida', () => {
    modulo.alVencerUnaReserva(vuelta);
    modulo.venceUnaReserva(en(-minutos(5)));

    vi.advanceTimersByTime(1000);
    expect(vuelta).toHaveBeenCalledTimes(1);
  });

  it('un vencimiento a más de 24 días no desborda el temporizador', () => {
    modulo.alVencerUnaReserva(vuelta);
    modulo.venceUnaReserva(en(minutos(30 * 24 * 60)));

    vi.advanceTimersByTime(1000);
    expect(vuelta).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2 ** 31 - 1);
    expect(vuelta).toHaveBeenCalledTimes(1);
  });
});
