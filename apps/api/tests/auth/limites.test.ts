import type { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { ipDe } from '../../src/middleware/limite';

// De quién es cada pedido, para el límite por IP (decisión 228).
const pedido = (ip: string, encabezados: Record<string, string> = {}) =>
  ({ ip, get: (nombre: string) => encabezados[nombre.toLowerCase()] }) as unknown as Request;

describe('la IP de quien pide', () => {
  it('en Railway es la de X-Real-IP, y no la del proxy que ve Express', () => {
    const ana = pedido('100.64.0.2', { 'x-real-ip': '190.1.1.1' });
    const beto = pedido('100.64.0.2', { 'x-real-ip': '190.2.2.2' });
    expect(ipDe(ana, true)).toBe('190.1.1.1');
    expect(ipDe(beto, true)).toBe('190.2.2.2');
  });

  it('afuera de Railway no se le cree a X-Real-IP, que lo escribe cualquiera', () => {
    expect(ipDe(pedido('192.168.0.9', { 'x-real-ip': '1.2.3.4' }), false)).toBe('192.168.0.9');
  });

  it('en Railway, sin el encabezado, vale la que ve Express', () => {
    expect(ipDe(pedido('100.64.0.2'), true)).toBe('100.64.0.2');
  });

  it('con IPv6, las direcciones de una misma conexión cuentan juntas', () => {
    expect(ipDe(pedido('2800:810:4a1:1200::1'), false)).toBe(ipDe(pedido('2800:810:4a1:1200:9:9:9:9'), false));
  });
});
