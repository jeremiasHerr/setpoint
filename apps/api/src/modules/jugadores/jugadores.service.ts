import { EstadoInscripcion, EstadoPartido, EstadoTorneo, MotivoRevision, type Prisma } from '@prisma/client';
import type { DatosCrearJugador, DatosEditarJugador, DatosUnirJugadores, JugadorPadron, VisitaPadron } from '@setpoint/shared';
import { DEL_PADRON } from '../../lib/padron';
import { administracionDe, organizacionDelTitular } from '../../lib/permisos';
import { prisma } from '../../lib/prisma';
import { COMO_SE_VINCULO, inscripcionesVigentes } from '../../lib/vinculacion';
import { ErrorHttp } from '../../middleware/errores';
import { nuevoCodigoDeLink } from '../link-personal/codigo';
import { mandarInvitacion, revisarEmailLibre } from './invitacion';
import { planDeUnion, type FichaParaUnir } from './union';
import { asignarPuestos, puntosVigentes } from '../ranking/ranking';

// Un W.O. cuenta como partido jugado: se registra 6-0 6-0 y entra en la tabla.
const PARTIDO_JUGADO = { estado: { in: [EstadoPartido.JUGADA, EstadoPartido.WALKOVER, EstadoPartido.DOBLE_WALKOVER] } };

type Nombre = { nombre: string; apellido: string };

export function nombreDeLaCuenta(jugador: Nombre & { pasaTelefono: boolean | null }, cuenta: Nombre) {
  const { nombre, apellido } = jugador.pasaTelefono ? cuenta : jugador;
  return `${nombre} ${apellido}`;
}

// También lo usa la revisión de vinculaciones: los puntos y el puesto salen de la misma cuenta.
export async function padronDe(organizacionId: number): Promise<JugadorPadron[]> {
  const ahora = new Date();
  const [jugadores, movimientos, abiertos] = await Promise.all([
    prisma.jugador.findMany({
      where: { organizacionId, ...DEL_PADRON },
      orderBy: [{ apellido: 'asc' }, { nombre: 'asc' }],
      include: {
        categoria: { select: { nombre: true } },
        usuario: { select: { nombre: true, apellido: true, email: true } },
        inscripciones: {
          where: inscripcionesVigentes(ahora),
          orderBy: { creadoEn: 'asc' },
          select: { estado: true, torneo: { select: { nombre: true, edicion: true } } },
        },
        _count: { select: { partidosComoA: { where: PARTIDO_JUGADO }, partidosComoB: { where: PARTIDO_JUGADO } } },
      },
    }),
    prisma.movimientoRanking.findMany({
      where: { organizacionId },
      select: { id: true, jugadorId: true, categoriaId: true, etapaId: true, puntos: true, fecha: true },
    }),
    prisma.torneo.findMany({
      where: { organizacionId, estado: EstadoTorneo.PUBLICADO },
      select: { categoriaId: true, nombre: true, edicion: true },
    }),
  ]);

  // El mensaje del link personal nombra la edición solo si hay una abierta en la categoría
  // (decisión 050); con dos, no sabría cuál.
  const edicionAbierta = (categoriaId: number | null) => {
    const deLaCategoria = abiertos.filter((t) => t.categoriaId === categoriaId);
    return deLaCategoria.length === 1 ? (deLaCategoria[0].edicion ?? deLaCategoria[0].nombre) : null;
  };

  // Cada categoría tiene su ranking: de cada jugador cuentan solo los movimientos de la
  // categoría en la que está hoy. Los de una categoría anterior quedan guardados.
  const categoriaDe = new Map(jugadores.map((j) => [j.id, j.categoriaId]));
  const puntos = puntosVigentes(movimientos.filter((m) => m.categoriaId === categoriaDe.get(m.jugadorId)));

  // Un jugador nuevo figura con 0 puntos desde que está en el padrón; uno de baja no figura.
  const enRanking = jugadores.filter((j) => j.activo && j.categoriaId !== null);
  const puestos = new Map<number, number>();
  for (const categoriaId of new Set(enRanking.map((j) => j.categoriaId))) {
    const deLaCategoria = enRanking.filter((j) => j.categoriaId === categoriaId);
    const puestosDeLaCategoria = asignarPuestos(new Map(deLaCategoria.map((j) => [j.id, puntos.get(j.id) ?? 0])));
    for (const [jugadorId, puesto] of puestosDeLaCategoria) puestos.set(jugadorId, puesto);
  }

  return jugadores.map((j) => ({
    id: j.id,
    nombre: j.nombre,
    apellido: j.apellido,
    categoria: j.categoria?.nombre ?? null,
    telefono: j.telefono ?? '',
    email: j.usuario?.email ?? j.email ?? '',
    activo: j.activo,
    puntos: puntos.get(j.id) ?? 0,
    puesto: puestos.get(j.id) ?? null,
    partidos: j._count.partidosComoA + j._count.partidosComoB,
    creadoEn: j.creadoEn.toISOString(),
    // Si lo sumó por email y la persona todavía no le pasó sus datos, el nombre es el que cargó la organización.
    cuenta: j.usuario && { nombre: nombreDeLaCuenta(j, j.usuario), email: j.usuario.email },
    codigoLink: j.codigoLink,
    edicionAbierta: edicionAbierta(j.categoriaId),
    revision: j.revision === MotivoRevision.RECLAMO ? 'reclamo' : j.revision === MotivoRevision.HOMONIMO ? 'homonimo' : null,
    vinculadoEn: j.usuario ? (j.vinculadoEn?.toISOString() ?? null) : null,
    vinculadoPor: j.usuario && j.vinculadoPor ? COMO_SE_VINCULO[j.vinculadoPor] : null,
    inscripciones: j.usuario
      ? j.inscripciones.map((i) => ({
          torneo: i.torneo.edicion ?? i.torneo.nombre,
          estado: i.estado === EstadoInscripcion.PAGADA ? 'pagada' : 'reservando',
        }))
      : [],
  }));
}

// La fila de un jugador sale del padrón completo porque su puesto depende de los demás.
async function filaDe(organizacionId: number, jugadorId: number) {
  const fila = (await padronDe(organizacionId)).find((j) => j.id === jugadorId);
  if (!fila) throw new ErrorHttp(404, 'JUGADOR_NO_ENCONTRADO');
  return fila;
}

async function idDeCategoria(organizacionId: number, nombre: string | null) {
  if (nombre === null) return null;
  const categoria = await prisma.categoria.findFirst({
    where: { organizacionId, activa: true, suelta: false, nombre: { equals: nombre, mode: 'insensitive' } },
    select: { id: true },
  });
  if (!categoria) throw new ErrorHttp(400, 'CATEGORIA_NO_ENCONTRADA');
  return categoria.id;
}

export async function listarPadron(slug: string, usuarioId: number) {
  const { organizacionId, esTitular } = await administracionDe(slug, usuarioId);
  const padron = await padronDe(organizacionId);
  if (esTitular) return padron;

  // Un colaborador elige de acá a quién inscribir a mano, y nada más (decisión 227): sin los contactos,
  // las cuentas ni los links personales.
  return padron.map((j) => ({
    ...j,
    telefono: '',
    email: '',
    cuenta: null,
    codigoLink: null,
    revision: null,
    vinculadoEn: null,
    vinculadoPor: null,
    inscripciones: [],
  }));
}

// Guarda que el administrador abrió el padrón y devuelve su visita anterior: "Nuevas" son las
// vinculaciones de después. Cada administrador tiene la suya (decisión 083).
export async function registrarVisita(slug: string, usuarioId: number): Promise<VisitaPadron> {
  const organizacionId = await organizacionDelTitular(slug, usuarioId);
  const admin = { usuarioId_organizacionId: { usuarioId, organizacionId } };
  const [antes] = await prisma.$transaction([
    prisma.adminOrganizacion.findUniqueOrThrow({ where: admin, select: { padronVistoEn: true } }),
    prisma.adminOrganizacion.update({ where: admin, data: { padronVistoEn: new Date() } }),
  ]);
  return { anterior: antes.padronVistoEn?.toISOString() ?? null };
}

// No se le crea ningún movimiento de ranking: entra con 0 puntos y sube al jugar.
export async function crearJugador(slug: string, usuarioId: number, datos: DatosCrearJugador) {
  const organizacionId = await organizacionDelTitular(slug, usuarioId);
  if (datos.email) await revisarEmailLibre(organizacionId, datos.email);

  const jugador = await prisma.jugador.create({
    data: {
      organizacionId,
      categoriaId: await idDeCategoria(organizacionId, datos.categoria),
      nombre: datos.nombre,
      apellido: datos.apellido,
      telefono: datos.telefono || null,
      email: datos.email || null,
    },
    include: { organizacion: { select: { nombre: true, slug: true } } },
  });
  if (jugador.email) mandarInvitacion(jugador.id, jugador.organizacion, { nombre: jugador.nombre, email: jugador.email });
  return filaDe(organizacionId, jugador.id);
}

async function verificarJugador(organizacionId: number, jugadorId: number) {
  if (!Number.isInteger(jugadorId)) throw new ErrorHttp(404, 'JUGADOR_NO_ENCONTRADO');

  // El filtro por organización es el aislamiento: el id solo no alcanza.
  const jugador = await prisma.jugador.findFirst({ where: { id: jugadorId, organizacionId, ...DEL_PADRON }, select: { id: true } });
  if (!jugador) throw new ErrorHttp(404, 'JUGADOR_NO_ENCONTRADO');
}

export async function editarJugador(slug: string, usuarioId: number, jugadorId: number, datos: DatosEditarJugador) {
  const organizacionId = await organizacionDelTitular(slug, usuarioId);
  await verificarJugador(organizacionId, jugadorId);

  const cambios: Prisma.JugadorUncheckedUpdateInput = {
    nombre: datos.nombre,
    apellido: datos.apellido,
    activo: datos.activo,
  };
  if (datos.categoria !== undefined) cambios.categoriaId = await idDeCategoria(organizacionId, datos.categoria);
  if (datos.telefono !== undefined) cambios.telefono = datos.telefono || null;

  // El email solo cambia si es otro: guardar el mismo no vuelve a mandar la invitación. Con cuenta
  // no se toca: es el de la persona, y la organización no lo cambia (04 §5.3). El panel lo manda
  // igual al guardar, con el de la cuenta, así que se ignora sin error.
  const antes = await prisma.jugador.findUniqueOrThrow({ where: { id: jugadorId }, select: { email: true, usuarioId: true } });
  const emailNuevo =
    !antes.usuarioId && datos.email !== undefined && (datos.email || null) !== antes.email ? datos.email || null : undefined;
  if (emailNuevo !== undefined) {
    if (emailNuevo) await revisarEmailLibre(organizacionId, emailNuevo, jugadorId);
    cambios.email = emailNuevo;
  }

  const jugador = await prisma.jugador.update({
    where: { id: jugadorId },
    data: cambios,
    include: { organizacion: { select: { nombre: true, slug: true } } },
  });
  if (emailNuevo) mandarInvitacion(jugadorId, jugador.organizacion, { nombre: jugador.nombre, email: emailNuevo });
  return filaDe(organizacionId, jugadorId);
}

// Vuelve a mandar la invitación al email que ya tiene, por si no le llegó o la borró.
export async function reenviarInvitacion(slug: string, usuarioId: number, jugadorId: number) {
  const organizacionId = await organizacionDelTitular(slug, usuarioId);
  await verificarJugador(organizacionId, jugadorId);

  const jugador = await prisma.jugador.findUniqueOrThrow({
    where: { id: jugadorId },
    select: { nombre: true, email: true, usuarioId: true, organizacion: { select: { nombre: true, slug: true } } },
  });
  if (jugador.usuarioId) throw new ErrorHttp(409, 'JUGADOR_CON_CUENTA');
  if (!jugador.email) throw new ErrorHttp(400, 'SIN_EMAIL');

  mandarInvitacion(jugadorId, jugador.organizacion, { nombre: jugador.nombre, email: jugador.email });
  return filaDe(organizacionId, jugadorId);
}

// El perfil queda libre, y sin nada para revisar: ya no hay vinculación de la que dudar.
export const SIN_VINCULAR = {
  usuarioId: null,
  vinculadoEn: null,
  vinculadoPor: null,
  revision: null,
  reclamadoPorId: null,
  reclamadoEn: null,
  pasaTelefono: true,
} satisfies Prisma.JugadorUncheckedUpdateInput;

// Revierte una vinculación equivocada: el perfil vuelve a quedar libre para que lo reclame
// el jugador correcto. Puntos, partidos e inscripciones cuelgan del Jugador, no de la cuenta,
// así que no se tocan. La cuenta tampoco se borra: puede seguir vinculada a otros circuitos.
export async function desvincularCuenta(slug: string, usuarioId: number, jugadorId: number) {
  const organizacionId = await organizacionDelTitular(slug, usuarioId);
  await verificarJugador(organizacionId, jugadorId);

  await prisma.jugador.update({ where: { id: jugadorId }, data: SIN_VINCULAR });
  return filaDe(organizacionId, jugadorId);
}

// Crea el link personal, o uno nuevo si el anterior se mandó a quien no era: el viejo deja de andar
// y no se guarda (decisión 050).
export async function generarLink(slug: string, usuarioId: number, jugadorId: number) {
  const organizacionId = await organizacionDelTitular(slug, usuarioId);
  await verificarJugador(organizacionId, jugadorId);

  await prisma.jugador.update({ where: { id: jugadorId }, data: { codigoLink: nuevoCodigoDeLink() } });
  return filaDe(organizacionId, jugadorId);
}

// ---------------------------------------------------------------------------------------------
// Unir con otro jugador (decisión 187)
// ---------------------------------------------------------------------------------------------

type Db = Prisma.TransactionClient;

async function fichaParaUnir(db: Db, organizacionId: number, jugadorId: number): Promise<FichaParaUnir> {
  // El filtro por organización es el aislamiento: el id solo no alcanza.
  const j = await db.jugador.findFirst({
    where: { id: jugadorId, organizacionId, ...DEL_PADRON },
    include: {
      inscripciones: { select: { torneoId: true, torneo: { select: { nombre: true } } } },
      _count: { select: { movimientos: true } },
    },
  });
  if (!j) throw new ErrorHttp(404, 'JUGADOR_NO_ENCONTRADO');
  const [partidos, resultadosPropuestos] = await Promise.all([
    db.partido.count({ where: { OR: [{ jugadorAId: j.id }, { jugadorBId: j.id }] } }),
    db.resultadoPropuesto.count({ where: { organizacionId, jugadorId: j.id } }),
  ]);
  return {
    id: j.id,
    nombre: j.nombre,
    apellido: j.apellido,
    usuarioId: j.usuarioId,
    conRevision: j.revision !== null,
    telefono: j.telefono,
    email: j.email,
    dni: j.dni,
    fotoUrl: j.fotoUrl,
    inscripciones: j.inscripciones.map((i) => ({ torneoId: i.torneoId, torneo: i.torneo.nombre })),
    partidos,
    movimientos: j._count.movimientos,
    resultadosPropuestos,
  };
}

// La simulación y la unión usan esta misma cuenta: lo que el modal dice es lo que se hace.
async function planear(db: Db, organizacionId: number, quedaId: number, otroId: number) {
  if (!Number.isInteger(quedaId) || !Number.isInteger(otroId)) throw new ErrorHttp(404, 'JUGADOR_NO_ENCONTRADO');
  const [queda, otro] = await Promise.all([fichaParaUnir(db, organizacionId, quedaId), fichaParaUnir(db, organizacionId, otroId)]);
  const entreSi =
    queda.id === otro.id
      ? 0
      : await db.partido.count({
          where: {
            OR: [
              { jugadorAId: queda.id, jugadorBId: otro.id },
              { jugadorAId: otro.id, jugadorBId: queda.id },
            ],
          },
        });
  return planDeUnion(queda, otro, entreSi);
}

// Qué pasaría al unir, sin escribir nada.
export async function simularUnion(slug: string, usuarioId: number, quedaId: number, otroId: number) {
  const organizacionId = await organizacionDelTitular(slug, usuarioId);
  return (await planear(prisma, organizacionId, quedaId, otroId)).simulacion;
}

// Pasa al que queda todo lo del otro y borra al otro, en una transacción. El ranking y las
// posiciones se calculan al consultar desde los movimientos y los partidos: no hay nada que recalcular.
export async function unirJugadores(slug: string, usuarioId: number, quedaId: number, datos: DatosUnirJugadores) {
  const organizacionId = await organizacionDelTitular(slug, usuarioId);
  const { otroId } = datos;

  await prisma.$transaction(
    async (tx) => {
      const { simulacion, herencia } = await planear(tx, organizacionId, quedaId, otroId);
      if (simulacion.impedimentos.length > 0) {
        throw new ErrorHttp(409, 'NO_SE_PUEDE_UNIR', { impedimento: simulacion.impedimentos.join(' ') });
      }

      // La cuenta es única por organización: se libera del otro antes de pasarla, con cómo y cuándo se vinculó.
      const cambios: Prisma.JugadorUncheckedUpdateInput = {};
      if (herencia.usuarioId !== undefined) {
        const delOtro = await tx.jugador.findUniqueOrThrow({ where: { id: otroId }, select: { vinculadoEn: true, vinculadoPor: true, pasaTelefono: true } });
        await tx.jugador.update({ where: { id: otroId }, data: SIN_VINCULAR });
        cambios.usuarioId = herencia.usuarioId;
        cambios.vinculadoEn = delOtro.vinculadoEn;
        cambios.vinculadoPor = delOtro.vinculadoPor;
        cambios.pasaTelefono = delOtro.pasaTelefono;
      }
      for (const campo of ['telefono', 'email', 'dni', 'fotoUrl'] as const) {
        if (herencia[campo] !== undefined) cambios[campo] = herencia[campo];
      }
      if (datos.nombreDe === 'otro') {
        cambios.nombre = simulacion.otro.nombre;
        cambios.apellido = simulacion.otro.apellido;
      }

      await tx.inscripcion.updateMany({ where: { jugadorId: otroId }, data: { jugadorId: quedaId } });
      await tx.partido.updateMany({ where: { jugadorAId: otroId }, data: { jugadorAId: quedaId } });
      await tx.partido.updateMany({ where: { jugadorBId: otroId }, data: { jugadorBId: quedaId } });
      await tx.partido.updateMany({ where: { ganadorId: otroId }, data: { ganadorId: quedaId } });
      await tx.movimientoRanking.updateMany({ where: { organizacionId, jugadorId: otroId }, data: { jugadorId: quedaId } });
      await tx.resultadoPropuesto.updateMany({ where: { organizacionId, jugadorId: otroId }, data: { jugadorId: quedaId } });
      // Ya no queda nada que apunte al otro: se borra, y con él su link personal.
      await tx.jugador.delete({ where: { id: otroId } });
      if (Object.keys(cambios).length > 0) await tx.jugador.update({ where: { id: quedaId }, data: cambios });
    },
    { timeout: 20_000 },
  );

  return filaDe(organizacionId, quedaId);
}
