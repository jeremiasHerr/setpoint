import { RolAdmin } from '@prisma/client';
import { ErrorHttp } from '../middleware/errores';
import { DEL_PADRON_ACTIVOS } from './padron';
import { prisma } from './prisma';

// La organización, si el usuario la administra, y si es su titular o un colaborador (decisión 227).
export async function administracionDe(slug: string, usuarioId: number) {
  const organizacion = await prisma.organizacion.findUnique({
    where: { slug },
    select: { id: true, admins: { where: { usuarioId }, select: { rol: true } } },
  });
  if (!organizacion) throw new ErrorHttp(404, 'ORGANIZACION_NO_ENCONTRADA');
  const [admin] = organizacion.admins;
  if (!admin) throw new ErrorHttp(403, 'SIN_PERMISO');
  return { organizacionId: organizacion.id, esTitular: admin.rol === RolAdmin.TITULAR };
}

// Para lo de los torneos: lo hacen el titular y sus colaboradores.
export async function organizacionAdministrada(slug: string, usuarioId: number) {
  return (await administracionDe(slug, usuarioId)).organizacionId;
}

// Para todo lo demás, solo el titular: Mercado Pago, la configuración del circuito, el padrón, la
// importación y quiénes colaboran (decisión 227).
export async function organizacionDelTitular(slug: string, usuarioId: number) {
  const { organizacionId, esTitular } = await administracionDe(slug, usuarioId);
  if (!esTitular) throw new ErrorHttp(403, 'SOLO_TITULAR');
  return organizacionId;
}

// El perfil de jugador del usuario en la organización, si juega en ella y no está de baja.
// Es el permiso de las rutas de /api/jugador (decisión 044).
export async function perfilDeJugador(slug: string, usuarioId: number) {
  const organizacion = await prisma.organizacion.findUnique({
    where: { slug },
    select: { id: true, jugadores: { where: { usuarioId, ...DEL_PADRON_ACTIVOS }, select: { id: true } } },
  });
  if (!organizacion) throw new ErrorHttp(404, 'ORGANIZACION_NO_ENCONTRADA');
  const [jugador] = organizacion.jugadores;
  if (!jugador) throw new ErrorHttp(403, 'SIN_PERFIL_DE_JUGADOR');
  return { organizacionId: organizacion.id, jugadorId: jugador.id };
}
