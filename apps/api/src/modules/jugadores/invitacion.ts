import { Vinculacion } from '@prisma/client';
import { enviarCorreo } from '../../lib/correo';
import { DEL_PADRON } from '../../lib/padron';
import { prisma } from '../../lib/prisma';
import { ErrorHttp } from '../../middleware/errores';

// La invitación a la app (decisión 174): la organización le carga el email a un jugador del padrón,
// le llega un mail para bajar la app, y al entrar con ese email el perfil se vincula solo.

// Donde se baja el APK. Sin ella, como en el docker compose de la entrega, el mail le dice que le
// pida el link a la organización: la app no está en ninguna tienda (decisión 097).
const URL_DESCARGA_APP = process.env.URL_DESCARGA_APP?.trim() || null;

type Invitado = { nombre: string; email: string };

export function textoDeLaInvitacion(organizacion: string, { nombre, email }: Invitado, urlApp = URL_DESCARGA_APP) {
  const bajarla = urlApp
    ? ['1. Bajá la app para Android desde este link:', '', urlApp]
    : [`1. Pedile a ${organizacion} el link para bajar la app para Android.`];

  return {
    asunto: `${organizacion} te invitó a Setpoint`,
    texto: [
      `Hola, ${nombre}:`,
      '',
      `${organizacion} te sumó a su circuito en Setpoint. Desde la app ves cuándo jugás, contra quién y tu lugar en el ranking.`,
      '',
      ...bajarla,
      '',
      `2. Entrá con este email: ${email}. Te llega un código de 6 dígitos para ingresar; no hay contraseña.`,
      '',
      'Si no jugás en este circuito, ignorá este mail.',
    ].join('\n'),
  };
}

// Se manda sin esperar: un mail que no sale no tiene que frenar el guardado del jugador.
export function mandarInvitacion(organizacion: string, invitado: Invitado) {
  const { asunto, texto } = textoDeLaInvitacion(organizacion, invitado);
  void enviarCorreo({ para: invitado.email, asunto, texto }).catch((error) =>
    console.error('No se pudo mandar la invitación a la app', error),
  );
}

// Una persona tiene un solo perfil por organización (04 §5.4): el email no puede estar en otro
// jugador del padrón, ni ser el de la cuenta de otro perfil vinculado.
export async function revisarEmailLibre(organizacionId: number, email: string, jugadorId?: number) {
  const otro = await prisma.jugador.findFirst({
    where: {
      organizacionId,
      ...DEL_PADRON,
      id: jugadorId ? { not: jugadorId } : undefined,
      OR: [{ email }, { usuario: { email } }],
    },
    select: { id: true },
  });
  if (otro) throw new ErrorHttp(409, 'EMAIL_EN_OTRO_JUGADOR');
}

// Al verificar un código: los perfiles sin cuenta que tienen este email quedan vinculados a ella.
// No en una organización donde la persona ya tiene perfil: sería un segundo perfil suyo ahí.
// Aparecen en las vinculaciones nuevas del padrón, como cualquier otra.
export async function vincularInvitaciones(usuarioId: number, email: string) {
  const invitados = await prisma.jugador.findMany({
    where: { email, usuarioId: null, ...DEL_PADRON },
    orderBy: { creadoEn: 'asc' },
    select: { id: true, organizacionId: true, nombre: true, apellido: true },
  });
  if (invitados.length === 0) return;

  const yaTiene = new Set(
    (await prisma.jugador.findMany({ where: { usuarioId, ...DEL_PADRON }, select: { organizacionId: true } })).map(
      (j) => j.organizacionId,
    ),
  );
  const vistas = new Set<number>();
  for (const { id, organizacionId, nombre, apellido } of invitados) {
    if (yaTiene.has(organizacionId) || vistas.has(organizacionId)) continue;
    vistas.add(organizacionId);
    // Con usuarioId null en el filtro: si otra verificación lo vinculó recién, no se pisa.
    const { count } = await prisma.jugador.updateMany({
      where: { id, usuarioId: null },
      data: { usuarioId, vinculadoEn: new Date(), vinculadoPor: Vinculacion.INVITACION, revision: null },
    });
    // La cuenta recién creada no tiene nombre: sale del primer perfil que vincula (04 §5.4).
    if (count > 0) await prisma.usuario.updateMany({ where: { id: usuarioId, nombre: '' }, data: { nombre, apellido } });
  }
}
