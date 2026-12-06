import { EstadoTorneo } from '@prisma/client';
import type { MisTorneos, TorneoDelJugador } from '@setpoint/shared';
import { perfilDeJugador } from '../../lib/permisos';
import { prisma } from '../../lib/prisma';
import { estadoDe } from '../inscripcion/estados';
import { ocupanCupo } from '../inscripcion/inscripcion.service';
import { compararTorneos, esNuevo, faseDelTorneo, inscripcionQueCuenta, momentoDelTorneo, vaEnLaLista } from './mis-torneos';

// La web, para el link de cada torneo: el mismo que se comparte por el grupo (decisión 140).
const WEB_URL = process.env.WEB_URL ?? 'http://localhost:5173';

// Los terminados que se muestran: los últimos, no la historia entera.
const TERMINADOS = 10;

// Tus torneos (decisión 182): los del circuito y los sueltos en los que está, y los que tienen la
// inscripción abierta y en los que se puede anotar. Un torneo del circuito es de una categoría:
// se ofrece solo si es la suya. Uno suelto admite a cualquiera del padrón (decisión 089).
export async function misTorneos(slug: string, usuarioId: number): Promise<MisTorneos> {
  const { organizacionId, jugadorId } = await perfilDeJugador(slug, usuarioId);
  const ahora = new Date();

  const jugador = await prisma.jugador.findUniqueOrThrow({ where: { id: jugadorId }, select: { categoriaId: true } });
  const torneos = await prisma.torneo.findMany({
    where: {
      organizacionId,
      estado: { notIn: [EstadoTorneo.BORRADOR, EstadoTorneo.CANCELADO] },
      OR: [{ estado: EstadoTorneo.PUBLICADO }, { inscripciones: { some: { jugadorId } } }],
    },
    orderBy: { id: 'desc' },
    include: {
      categoria: { select: { nombre: true, suelta: true } },
      inscripciones: { where: { jugadorId }, select: { estado: true, reservaVence: true, resueltaEn: true, grupo: true } },
    },
  });

  const ocupados = await prisma.inscripcion.groupBy({
    by: ['torneoId'],
    where: { AND: [{ torneoId: { in: torneos.map((t) => t.id) } }, ocupanCupo(ahora)] },
    _count: { _all: true },
  });
  const ocupadosPorTorneo = new Map(ocupados.map((o) => [o.torneoId, o._count._all]));

  const lista: TorneoDelJugador[] = [];
  for (const torneo of torneos) {
    const momento = momentoDelTorneo(torneo.estado, torneo.sorteoConfirmado);
    if (!momento) continue;
    const [inscripcion] = torneo.inscripciones;
    const miInscripcion = inscripcionQueCuenta(inscripcion ? estadoDe(inscripcion, ahora, torneo.sorteoConfirmado) : null);
    const puedeAnotarse = torneo.categoria.suelta || torneo.categoriaId === jugador.categoriaId;
    if (!vaEnLaLista(momento, miInscripcion, puedeAnotarse)) continue;

    lista.push({
      id: torneo.id,
      nombre: torneo.edicion ?? torneo.nombre,
      categoria: torneo.categoria.nombre,
      suelto: torneo.categoria.suelta,
      momento,
      fase: faseDelTorneo(torneo.estado, momento),
      miInscripcion,
      grupo: torneo.sorteoConfirmado ? (inscripcion?.grupo ?? null) : null,
      cierreInscripcion: torneo.cierreInscripcion?.toISOString() ?? null,
      fechaInicio: torneo.fechaInicio?.toISOString() ?? null,
      cupo: torneo.cupo,
      ocupados: ocupadosPorTorneo.get(torneo.id) ?? 0,
      listaDeEspera: torneo.tieneListaEspera ? { horas: torneo.horasReservaListaEspera } : null,
      precio: torneo.precio.toNumber(),
      cantidadGrupos: torneo.cantidadGrupos,
      clasificanPorGrupo: torneo.clasificanPorGrupo,
      tieneComplementaria: torneo.tieneComplementaria,
      link: `${WEB_URL}/inscripcion/${slug}/${torneo.slugPublico ?? torneo.id}`,
      nuevo: esNuevo(momento, miInscripcion, torneo.creadoEn, ahora),
    });
  }

  const ordenados = lista.sort(compararTorneos);
  const terminados = ordenados.filter((t) => t.momento === 'terminado').slice(0, TERMINADOS);
  return { torneos: [...ordenados.filter((t) => t.momento !== 'terminado'), ...terminados] };
}
