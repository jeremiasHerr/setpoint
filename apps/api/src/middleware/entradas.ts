import express, { type RequestHandler } from 'express';

// Los textos que Postgres o Prisma no pueden guardar: el carácter nulo y la mitad de un emoji. No los
// escribe ninguna pantalla. Se rechazan acá, antes de llegar a una consulta, donde terminaban en un 500.
const NO_SE_PUEDE_GUARDAR = /[\0\p{Surrogate}]/u;

export const revisarDireccion: RequestHandler = (req, res, next) => {
  if (/%00/.test(req.originalUrl)) {
    res.status(400).json({ error: 'PEDIDO_INVALIDO' });
    return;
  }
  next();
};

function revisar(_clave: string, valor: unknown) {
  if (typeof valor === 'string' && NO_SE_PUEDE_GUARDAR.test(valor)) throw new SyntaxError('Texto que no se puede guardar');
  return valor;
}

// El cuerpo se revisa mientras se lee: un texto así responde como un JSON mal armado.
export const leerJson = express.json({ reviver: revisar });
