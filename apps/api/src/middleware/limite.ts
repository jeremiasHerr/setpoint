import type { Request } from 'express';
import { ipKeyGenerator, rateLimit, type Options } from 'express-rate-limit';

// De quién es el pedido. En Railway, X-Forwarded-For trae dos direcciones, la de la persona y la de un
// proxy de ellos, y req.ip se queda con la segunda: todos compartían el mismo cupo. X-Real-IP trae la
// de la persona, y Railway la pisa siempre, así que no se puede falsear (decisión 228). Afuera de
// Railway ese encabezado lo escribe cualquiera: ahí vale req.ip.
export function ipDe(req: Request, enRailway = Boolean(process.env.RAILWAY_PROJECT_ID)) {
  return ipKeyGenerator((enRailway && req.get('x-real-ip')) || req.ip || '');
}

// Los límites van en memoria: se reinician con la API, y alcanza mientras haya una sola instancia
// (decisión 052). El límite por email y los intentos de cada código se cuentan en la base, aparte.
function limite(opciones: Partial<Options>) {
  return rateLimit({
    windowMs: 15 * 60_000,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    keyGenerator: (req) => ipDe(req),
    handler: (_req, res) => {
      res.status(429).json({ error: 'DEMASIADOS_PEDIDOS' });
    },
    ...opciones,
  });
}

// Por IP, para lo que se puede pedir sin login, como los códigos de ingreso. Holgado para varios
// jugadores detrás de la misma conexión, como en un club.
export const limitePorIp = limite({ limit: 30 });

// Aparte, lo que solo busca: el padrón al inscribirse y de quién es un link. Con el mismo contador,
// buscarse gastaba los pedidos del código.
export const limiteDeBusquedaPorIp = limite({ limit: 60 });

// El ingreso con contraseña: solo cuentan los intentos que fallan (decisión 228). Por IP, y por email
// para quien prueba una cuenta desde muchas conexiones. El del email es más alto que el de la IP: desde
// una sola conexión no se puede dejar afuera al dueño de la cuenta. Va después de `validar`.
export const limiteDeIngresoPorIp = limite({ limit: 30, skipSuccessfulRequests: true });
export const limiteDeIngresoPorEmail = limite({
  limit: 50,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `email-${req.body.email}`,
});

// Los avisos de Mercado Pago: solo cuentan los que fallan. Cada aviso consulta el pago con la cuenta del
// circuito, y sin esto se podían inventar números sin parar. Los de verdad salen bien, y los que fallen
// porque Mercado Pago está caído los vuelve a mandar más tarde.
export const limiteDeAvisosPorIp = limite({ limit: 60, skipSuccessfulRequests: true });

// Segunda capa para las rutas que llaman a un modelo (decisión 121): por usuario, en memoria. Frena
// a quien aprieta el botón en ráfaga sin gastar una consulta a la base. El límite que sobrevive a un
// reinicio, y el tope de gasto, se cuentan en la base (lib/limite-ia.ts). Va después de `autenticar`.
export const limiteDeIaPorUsuario = limite({
  limit: 6,
  keyGenerator: (_req, res) => `usuario-${res.locals.usuarioId}`,
  handler: (_req, res) => {
    res.status(429).json({ error: 'LIMITE_DE_PEDIDOS_IA' });
  },
});
