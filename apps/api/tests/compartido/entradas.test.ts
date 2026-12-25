import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import { Prisma } from '@prisma/client';
import express from 'express';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { leerJson, revisarDireccion } from '../../src/middleware/entradas';
import { manejarErrores } from '../../src/middleware/errores';

// Un pedido mal armado responde con un error del que pide, y no con un 500 de la API.
describe('pedidos inválidos', () => {
  let servidor: Server;
  let url: string;
  const errores = vi.spyOn(console, 'error').mockImplementation(() => {});

  beforeAll(async () => {
    const app = express().use(revisarDireccion).use(leerJson);
    app.get('/torneos/:id', () => {
      // Lo que tira Prisma con un id que no entra en un entero de la base.
      throw new Prisma.PrismaClientUnknownRequestError(
        'ConversionError("Unable to fit integer value \'99999999999\' into an INT4 (32-bit signed integer).")',
        { clientVersion: 'x' },
      );
    });
    app.get('/roto', () => {
      throw new Error('algo nuestro');
    });
    app.post('/jugadores', (req, res) => void res.json(req.body));
    app.use(manejarErrores);
    await new Promise<void>((listo) => {
      servidor = app.listen(0, () => listo());
    });
    url = `http://localhost:${(servidor.address() as AddressInfo).port}`;
  });
  afterAll(() => {
    servidor.close();
    errores.mockRestore();
  });

  const crear = (cuerpo: string) =>
    fetch(`${url}/jugadores`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: cuerpo });

  it('un id que no entra en la base es un 404', async () => {
    const respuesta = await fetch(`${url}/torneos/99999999999`);
    expect(respuesta.status).toBe(404);
    expect(await respuesta.json()).toEqual({ error: 'NO_ENCONTRADO' });
  });

  it('una dirección mal codificada, o con un carácter nulo, es un 400', async () => {
    expect((await fetch(`${url}/torneos/%E0%A4%A`)).status).toBe(400);
    expect((await fetch(`${url}/torneos/a%00b`)).status).toBe(400);
  });

  it('un texto que la base no puede guardar es un 400, en cualquier campo', async () => {
    expect((await crear('{"nombre":"a\\u0000b"}')).status).toBe(400);
    expect((await crear('{"datos":[{"nombre":"a\\ud800b"}]}')).status).toBe(400);
  });

  it('los acentos y los emojis enteros pasan', async () => {
    const jugador = { nombre: 'Martín Ñandú 🎾', apellido: '\ud83c\udfbe' };
    expect(await (await crear(JSON.stringify(jugador))).json()).toEqual(jugador);
  });

  it('un cuerpo enorme es un 413', async () => {
    expect((await crear(JSON.stringify({ nombre: 'a'.repeat(200_000) }))).status).toBe(413);
  });

  it('un error nuestro sigue siendo un 500, y queda anotado', async () => {
    errores.mockClear();
    expect((await fetch(`${url}/roto`)).status).toBe(500);
    expect(errores).toHaveBeenCalledOnce();
  });
});
