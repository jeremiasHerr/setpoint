import type { RequestHandler } from 'express';
import { prisma } from '../lib/prisma';
import { verificarToken } from '../lib/token';

// Exige un token válido en Authorization: Bearer <token> y deja el usuario en res.locals.usuarioId. La
// versión de sesión tiene que ser la de la cuenta: cambiar la contraseña cierra las otras (decisión 229).
export const autenticar: RequestHandler = async (req, res, next) => {
  const [esquema, token] = req.headers.authorization?.split(' ') ?? [];
  const sesion = esquema === 'Bearer' && token ? verificarToken(token) : null;
  const usuario = sesion && (await prisma.usuario.findUnique({ where: { id: sesion.usuarioId }, select: { versionSesion: true } }));

  if (!sesion || usuario?.versionSesion !== sesion.versionSesion) {
    res.status(401).json({ error: 'NO_AUTENTICADO' });
    return;
  }
  res.locals.usuarioId = sesion.usuarioId;
  next();
};
