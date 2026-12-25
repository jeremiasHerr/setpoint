import { EstadoInscripcion, EstadoPartido, EstadoTorneo, Vinculacion } from '@prisma/client';
import { enviarCorreo } from '../../lib/correo';
import { quedaCorreoDelCircuito } from '../../lib/limite-correos';
import { DEL_PADRON } from '../../lib/padron';
import { prisma } from '../../lib/prisma';
import { pasarTelefonoDeLaCuenta } from '../../lib/vinculacion';
import { ErrorHttp } from '../../middleware/errores';

// El email del jugador (decisión 174): la organización se lo carga a alguien que ya juega un torneo
// con la inscripción cerrada, por ejemplo uno importado o inscripto a mano. Le llega un mail con su
// torneo, y al entrar con ese email su perfil queda vinculado y ve sus partidos.

const WEB_URL = process.env.WEB_URL ?? 'http://localhost:5173';

// Los torneos que ya se están armando o jugando: la inscripción cerró y todavía no terminó.
const EN_JUEGO = [
  EstadoTorneo.INSCRIPCIONES_CERRADAS,
  EstadoTorneo.ZONAS_GENERADAS,
  EstadoTorneo.GRUPOS_EN_CURSO,
  EstadoTorneo.ELIMINATORIAS,
];

export type TorneoDelInvitado = {
  nombre: string;
  enVivo: string;
  // Con el sorteo confirmado: su zona y con quiénes la juega.
  zona: string | null;
  rivales: string[];
  // La fecha límite de su próximo partido sin jugar, si tiene.
  plazo: Date | null;
};

// Los que todavía se tienen que jugar: sin fecha, con fecha anotada o confirmada.
const SIN_JUGAR = [EstadoPartido.PENDIENTE_COORDINACION, EstadoPartido.ANOTADA, EstadoPartido.CONFIRMADA];

type Invitado = { nombre: string; email: string };

const fecha = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Argentina/Buenos_Aires' });

function enumerar(nombres: string[]) {
  return nombres.length <= 1 ? (nombres[0] ?? '') : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}`;
}

export function textoDeLaInvitacion(organizacion: string, { nombre, email }: Invitado, torneos: TorneoDelInvitado[]) {
  const parrafos = torneos.map((t) =>
    [
      `${t.nombre}:`,
      t.zona ? `Estás en la zona ${t.zona}${t.rivales.length ? `, con ${enumerar(t.rivales)}` : ''}.` : null,
      t.plazo ? `Tu próximo partido se juega hasta el ${fecha.format(t.plazo)}.` : null,
      `Seguí el torneo acá: ${t.enVivo}`,
    ]
      .filter(Boolean)
      .join('\n'),
  );

  return {
    asunto: torneos.length === 1 ? `Te sumaron a ${torneos[0].nombre}` : `${organizacion} te sumó a Setpoint`,
    texto: [
      `Hola, ${nombre}:`,
      '',
      torneos.length > 0
        ? `${organizacion} organiza en Setpoint ${torneos.length === 1 ? 'el torneo que estás jugando' : 'los torneos que estás jugando'}.`
        : `${organizacion} te sumó a su circuito en Setpoint.`,
      ...parrafos.flatMap((p) => ['', p]),
      '',
      `Cuando entres a Setpoint con este email (${email}), tus partidos ya van a estar ahí: te llega un código de 6 dígitos para ingresar, sin contraseña.`,
      '',
      'Si no jugás en este circuito, ignorá este mail.',
    ].join('\n'),
  };
}

// Sus torneos con la inscripción cerrada, con lo que necesita para empezar a jugar.
async function torneosDe(jugadorId: number, slug: string): Promise<TorneoDelInvitado[]> {
  const inscripciones = await prisma.inscripcion.findMany({
    where: { jugadorId, estado: EstadoInscripcion.PAGADA, torneo: { estado: { in: EN_JUEGO } } },
    orderBy: { creadoEn: 'asc' },
    select: { grupo: true, torneoId: true, torneo: { select: { nombre: true, edicion: true, sorteoConfirmado: true } } },
  });

  return Promise.all(
    inscripciones.map(async ({ grupo, torneoId, torneo }) => {
      const zona = torneo.sorteoConfirmado ? grupo : null;
      const [companeros, proximo] = await Promise.all([
        zona
          ? prisma.inscripcion.findMany({
              where: { torneoId, grupo: zona, estado: EstadoInscripcion.PAGADA, jugadorId: { not: jugadorId } },
              orderBy: { posicionSiembra: 'asc' },
              select: { jugador: { select: { nombre: true, apellido: true } } },
            })
          : [],
        prisma.partido.findFirst({
          where: { torneoId, estado: { in: SIN_JUGAR }, OR: [{ jugadorAId: jugadorId }, { jugadorBId: jugadorId }] },
          orderBy: { fechaLimite: 'asc' },
          select: { fechaLimite: true },
        }),
      ]);
      return {
        nombre: torneo.edicion ?? torneo.nombre,
        enVivo: `${WEB_URL}/c/${slug}/torneos/${torneoId}/en-vivo`,
        zona,
        rivales: companeros.map(({ jugador }) => `${jugador.nombre} ${jugador.apellido}`),
        plazo: proximo?.fechaLimite ?? null,
      };
    }),
  );
}

// Se manda sin esperar: un mail que no sale no tiene que frenar el guardado del jugador. Devuelve si
// salió, o si el circuito ya llegó al tope de mails del día (decisión 228).
export async function mandarInvitacion(jugadorId: number, organizacion: { id: number; nombre: string; slug: string }, invitado: Invitado) {
  if (!(await quedaCorreoDelCircuito(organizacion.id, invitado.email))) return false;
  void torneosDe(jugadorId, organizacion.slug)
    .then((torneos) => {
      const { asunto, texto } = textoDeLaInvitacion(organizacion.nombre, invitado, torneos);
      return enviarCorreo({ para: invitado.email, asunto, texto });
    })
    .catch((error) => console.error('No se pudo mandar el mail con el torneo', error));
  return true;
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
    if (count === 0) continue;
    await prisma.usuario.updateMany({ where: { id: usuarioId, nombre: '' }, data: { nombre, apellido } });
    await pasarTelefonoDeLaCuenta(prisma, usuarioId, id);
  }
}
