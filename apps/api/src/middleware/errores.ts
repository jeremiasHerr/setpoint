import { Prisma } from '@prisma/client';
import type { ErrorRequestHandler } from 'express';

export class ErrorHttp extends Error {
  constructor(
    public estado: number,
    public codigo: string,
    // Mensaje por campo, con la misma forma que responde `validar`.
    public campos?: Record<string, string>,
  ) {
    super(codigo);
  }
}

// Los dos textos con los que Prisma dice que un número no entra en un entero.
const NO_ENTRA = /Unable to fit (integer )?value/;

export const manejarErrores: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ErrorHttp) {
    res.status(err.estado).json(err.campos ? { error: err.codigo, campos: err.campos } : { error: err.codigo });
    return;
  }

  // Violación de un @unique: dos pedidos simultáneos pasaron el chequeo previo.
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
    res.status(409).json({ error: 'CONFLICTO' });
    return;
  }

  // Un número que no entra en la columna: un id inventado, que no puede ser de nada.
  if (err instanceof Error && NO_ENTRA.test(err.message) && err.constructor.name.startsWith('Prisma')) {
    res.status(404).json({ error: 'NO_ENCONTRADO' });
    return;
  }

  if (err?.type === 'entity.parse.failed' || err?.type === 'entity.verify.failed') {
    res.status(400).json({ error: 'JSON_INVALIDO' });
    return;
  }

  // Lo que rechaza Express antes de llegar a la ruta: un cuerpo enorme, una dirección mal codificada.
  if (Number.isInteger(err?.status) && err.status >= 400 && err.status < 500) {
    res.status(err.status).json({ error: 'PEDIDO_INVALIDO' });
    return;
  }

  console.error(err);
  res.status(500).json({ error: 'ERROR_INTERNO' });
};
