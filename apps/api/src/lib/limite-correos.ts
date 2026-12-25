import { TipoEnvio, type Prisma } from '@prisma/client';
import { prisma } from './prisma';

// Cuántos mails salen, para los que alguien puede hacer mandar a la casilla de otro (decisión 228): la
// recuperación de la contraseña, y los que dispara un circuito (la invitación a un jugador o a un
// colaborador, y los recordatorios). Un circuito lo crea cualquiera, y el plan de Resend manda pocos por
// día: sin tope, dejaba a todos sin los códigos de ingreso. Los códigos tienen su límite en
// auth.service.ts, y lo que responde a algo que hizo la persona, como el comprobante, no se cuenta.

const HORA_MS = 60 * 60_000;
const DIA_MS = 24 * HORA_MS;

const RECUPERACIONES_POR_HORA = 3;
const POR_CASILLA_POR_DIA = 5;
const POR_CIRCUITO_POR_DIA = 40;

// Entre todos los circuitos. El plan gratis de Resend son 100 por día: lo que queda es para los códigos
// y los comprobantes.
function porDiaEnTotal(valor = process.env.CORREOS_DE_CIRCUITOS_POR_DIA) {
  const n = Number(valor);
  return Number.isInteger(n) && n > 0 ? n : 60;
}

type Tope = { donde: Prisma.EnvioDeCorreoWhereInput; desdeMs: number; maximo: number };

// Anota el envío y dice si entra en todos los topes. Se anota primero y se cuenta después, hasta el suyo
// inclusive: contando antes, muchos pedidos a la vez pasaban todos. El que no entra se borra.
async function anotarSiQueda(datos: Prisma.EnvioDeCorreoUncheckedCreateInput, topes: Tope[]) {
  const ahora = Date.now();
  const { id } = await prisma.envioDeCorreo.create({ data: datos });
  const cuentas = await Promise.all(
    topes.map(({ donde, desdeMs }) =>
      prisma.envioDeCorreo.count({ where: { ...donde, tipo: datos.tipo, id: { lte: id }, creadoEn: { gte: new Date(ahora - desdeMs) } } }),
    ),
  );
  const queda = cuentas.every((cuenta, i) => cuenta <= topes[i].maximo);
  // De paso se borran los que ya no cuentan para ningún tope: no hace falta guardar a quién se le escribió.
  await prisma.envioDeCorreo.deleteMany({ where: { OR: [{ creadoEn: { lt: new Date(ahora - DIA_MS) } }, ...(queda ? [] : [{ id }])] } });
  return queda;
}

export function quedaCorreoDeRecuperacion(email: string) {
  return anotarSiQueda({ tipo: TipoEnvio.RECUPERACION, email }, [{ donde: { email }, desdeMs: HORA_MS, maximo: RECUPERACIONES_POR_HORA }]);
}

export function quedaCorreoDelCircuito(organizacionId: number, email: string) {
  return anotarSiQueda({ tipo: TipoEnvio.CIRCUITO, organizacionId, email }, [
    { donde: { email }, desdeMs: DIA_MS, maximo: POR_CASILLA_POR_DIA },
    { donde: { organizacionId }, desdeMs: DIA_MS, maximo: POR_CIRCUITO_POR_DIA },
    { donde: {}, desdeMs: DIA_MS, maximo: porDiaEnTotal() },
  ]);
}
