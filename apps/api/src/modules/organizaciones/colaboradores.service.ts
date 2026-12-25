import { createHash, randomBytes } from 'node:crypto';
import { RolAdmin } from '@prisma/client';
import { MAXIMO_COLABORADORES, type Colaboradores, type DatosInvitarColaborador } from '@setpoint/shared';
import { enviarCorreo } from '../../lib/correo';
import { quedaCorreoDelCircuito } from '../../lib/limite-correos';
import { organizacionDelTitular } from '../../lib/permisos';
import { prisma } from '../../lib/prisma';
import { ErrorHttp } from '../../middleware/errores';

// Quienes ayudan a organizar (decisión 227). El titular los invita por email, y entran con el link que
// les llega: aceptar está en auth/invitacion.service.ts, porque es sin sesión.

const WEB_URL = process.env.WEB_URL ?? 'http://localhost:5173';
const DIAS_DE_LA_INVITACION = 7;

// El código tiene 192 bits al azar: a diferencia del de 6 dígitos, un hash simple alcanza.
export function hashDeInvitacion(codigo: string) {
  return createHash('sha256').update(codigo).digest('hex');
}

async function colaboradoresDe(organizacionId: number): Promise<Colaboradores> {
  const [admins, invitaciones] = await Promise.all([
    prisma.adminOrganizacion.findMany({
      where: { organizacionId, rol: RolAdmin.COLABORADOR },
      orderBy: { creadoEn: 'asc' },
      select: { id: true, usuario: { select: { nombre: true, apellido: true, email: true } } },
    }),
    prisma.invitacionColaborador.findMany({ where: { organizacionId }, orderBy: { creadoEn: 'asc' } }),
  ]);
  return {
    colaboradores: admins.map(({ id, usuario }) => ({ id, ...usuario })),
    invitaciones: invitaciones.map(({ id, email, venceEn }) => ({ id, email, vencida: venceEn <= new Date() })),
  };
}

export async function listarColaboradores(slug: string, usuarioId: number) {
  return colaboradoresDe(await organizacionDelTitular(slug, usuarioId));
}

export async function invitarColaborador(slug: string, usuarioId: number, { email }: DatosInvitarColaborador) {
  const organizacionId = await organizacionDelTitular(slug, usuarioId);

  // Una cuenta administra un solo circuito: al ingresar no se elige (decisión 002).
  const administra = await prisma.adminOrganizacion.findFirst({ where: { usuario: { email } }, select: { organizacionId: true } });
  if (administra) throw new ErrorHttp(409, administra.organizacionId === organizacionId ? 'YA_ADMINISTRA' : 'ADMINISTRA_OTRO_CIRCUITO');

  const [colaboradores, invitados] = await Promise.all([
    prisma.adminOrganizacion.count({ where: { organizacionId, rol: RolAdmin.COLABORADOR } }),
    prisma.invitacionColaborador.count({ where: { organizacionId, email: { not: email } } }),
  ]);
  if (colaboradores + invitados >= MAXIMO_COLABORADORES) throw new ErrorHttp(409, 'DEMASIADOS_COLABORADORES');

  // Antes de renovar el link: si el mail no va a salir, el anterior sigue sirviendo.
  if (!(await quedaCorreoDelCircuito(organizacionId, email))) throw new ErrorHttp(429, 'TOPE_DE_CORREOS');

  // Invitar de nuevo renueva el link: el anterior deja de servir.
  const codigo = randomBytes(24).toString('base64url');
  const datos = { codigoHash: hashDeInvitacion(codigo), venceEn: new Date(Date.now() + DIAS_DE_LA_INVITACION * 24 * 60 * 60_000) };
  const [quien, { organizacion }] = await Promise.all([
    prisma.usuario.findUniqueOrThrow({ where: { id: usuarioId }, select: { nombre: true, apellido: true } }),
    prisma.invitacionColaborador.upsert({
      where: { organizacionId_email: { organizacionId, email } },
      create: { organizacionId, email, ...datos },
      update: datos,
      select: { organizacion: { select: { nombre: true } } },
    }),
  ]);

  // El link va solo por email, nunca en la respuesta: quien lo abre elige la contraseña de esa cuenta.
  void enviarCorreo({
    para: email,
    asunto: `Te invitaron a organizar ${organizacion.nombre} en Setpoint`,
    texto: [
      `${`${quien.nombre} ${quien.apellido}`.trim()} te invitó a organizar los torneos de ${organizacion.nombre} en Setpoint.`,
      '',
      'Vas a poder armar torneos, manejar las inscripciones, sortear las zonas y cargar los resultados. Para aceptar, entrá acá:',
      '',
      `${WEB_URL}/ingresar/invitacion/${codigo}`,
      '',
      `El link es solo para vos, vale por ${DIAS_DE_LA_INVITACION} días y sirve una sola vez. Si no conocés a quien te invitó, ignorá este mail.`,
    ].join('\n'),
  }).catch((error) => console.error('No se pudo mandar la invitación', error));

  return colaboradoresDe(organizacionId);
}

export async function cancelarInvitacion(slug: string, usuarioId: number, id: number) {
  const organizacionId = await organizacionDelTitular(slug, usuarioId);
  await prisma.invitacionColaborador.deleteMany({ where: { id, organizacionId } });
  return colaboradoresDe(organizacionId);
}

// El permiso se consulta en cada pedido: deja de poder en el momento, aunque tenga la sesión abierta.
// Lo que cargó queda, y su cuenta también. El titular no se puede sacar.
export async function quitarColaborador(slug: string, usuarioId: number, id: number) {
  const organizacionId = await organizacionDelTitular(slug, usuarioId);
  await prisma.adminOrganizacion.deleteMany({ where: { id, organizacionId, rol: RolAdmin.COLABORADOR } });
  return colaboradoresDe(organizacionId);
}
