import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import express from 'express';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { webhookRouter } from '../../src/modules/pagos/webhook.routes';

// El aviso de Mercado Pago (05-pagos §5) y su límite (decisión 228), sin base: qué llega a consultarse.
const pagos = vi.hoisted(() => ({ procesarNotificacion: vi.fn(async (_pagoId: string, _organizacionId: number) => {}) }));
vi.mock('../../src/modules/pagos/pagos.service', () => pagos);

describe('avisos de Mercado Pago', () => {
  let servidor: Server;
  let url: string;

  beforeAll(async () => {
    const app = express()
      .set('trust proxy', 1)
      .use(express.json())
      .use('/', webhookRouter)
      .use(((_error, _req, res, _next) => res.status(500).end()) as express.ErrorRequestHandler);
    await new Promise<void>((listo) => {
      servidor = app.listen(0, () => listo());
    });
    url = `http://localhost:${(servidor.address() as AddressInfo).port}/`;
  });
  afterAll(() => servidor.close());
  beforeEach(() => pagos.procesarNotificacion.mockReset().mockResolvedValue(undefined));

  const avisar = (id: string, ip = '190.0.0.1', organizacion = '7') =>
    fetch(`${url}?organizacion=${organizacion}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': ip },
      body: JSON.stringify({ type: 'payment', data: { id } }),
    }).then((r) => r.status);

  it('consulta el pago con la organización de la dirección', async () => {
    expect(await avisar('1234567890')).toBe(200);
    expect(pagos.procesarNotificacion).toHaveBeenCalledWith('1234567890', 7);
  });

  it('lo que no es un número de pago no se consulta, y responde 200 para que no lo reenvíe', async () => {
    for (const id of ['../../users/me', '12a', '', '9'.repeat(21)]) expect(await avisar(id)).toBe(200);
    expect(pagos.procesarNotificacion).not.toHaveBeenCalled();
  });

  it('después de 60 avisos que fallan, esa conexión espera; los que salen bien no cuentan', async () => {
    for (let i = 0; i < 70; i++) expect(await avisar('1', '190.0.0.2')).toBe(200);

    pagos.procesarNotificacion.mockRejectedValue(new Error('no existe'));
    const estados = [];
    for (let i = 0; i < 65; i++) estados.push(await avisar('1', '190.0.0.2'));
    expect(estados.filter((e) => e === 500)).toHaveLength(60);
    expect(estados.slice(60).every((e) => e === 429)).toBe(true);

    pagos.procesarNotificacion.mockResolvedValue(undefined);
    expect(await avisar('1', '190.0.0.3')).toBe(200);
  });
});
