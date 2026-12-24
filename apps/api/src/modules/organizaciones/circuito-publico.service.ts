import { EstadoTorneo } from '@prisma/client';
import {
  nombreCuadroConsuelo,
  type CampeonDelTorneo,
  type CircuitoPublico,
  type Contacto,
  type TorneoAbierto,
  type TorneoEnJuego,
} from '@setpoint/shared';
import { diaEnArgentina } from '../../lib/fechas';
import { prisma } from '../../lib/prisma';
import { ErrorHttp } from '../../middleware/errores';
import { rankingPublico } from '../ranking/ranking-publico.service';
import { faseDelTorneo, NO_PUBLICOS, OCUPAN_CUPO } from '../torneos/torneo-publico';
import { avance, campeones, seJugaronLasFinales } from './circuito-publico';

const LOS_PRIMEROS = 3;

// Lo que ve cualquiera en setpoint.com.ar/<slug> (decisión 226). Sin login: de los jugadores va solo el
// nombre, y los contactos son los que la organización cargó para que le escriban (decisión 091).
export async function circuitoPublico(slug: string): Promise<CircuitoPublico> {
  const organizacion = await prisma.organizacion.findUnique({
    where: { slug },
    select: {
      id: true,
      nombre: true,
      slug: true,
      usaRanking: true,
      nombreCuadroConsuelo: true,
      contactos: { orderBy: { orden: 'asc' }, select: { tipo: true, valor: true } },
      categorias: { where: { activa: true, suelta: false }, orderBy: { orden: 'asc' }, select: { nombre: true } },
    },
  });
  if (!organizacion) throw new ErrorHttp(404, 'ORGANIZACION_NO_ENCONTRADA');

  const [torneos, ranking] = await Promise.all([
    prisma.torneo.findMany({
      where: { organizacionId: organizacion.id, estado: { notIn: NO_PUBLICOS } },
      orderBy: { id: 'desc' },
      select: {
        id: true,
        slugPublico: true,
        nombre: true,
        edicion: true,
        estado: true,
        cierreInscripcion: true,
        fechaInicio: true,
        cerradoEn: true,
        precio: true,
        cupo: true,
        tieneListaEspera: true,
        categoria: { select: { nombre: true } },
        _count: { select: { inscripciones: { where: { estado: { in: OCUPAN_CUPO } } } } },
        partidos: {
          select: {
            cuadro: true,
            ronda: true,
            estado: true,
            jugadorAId: true,
            jugadorBId: true,
            ganadorId: true,
            fechaAcordada: true,
            ganador: { select: { id: true, nombre: true, apellido: true } },
          },
        },
      },
    }),
    rankingPublico(slug),
  ]);

  const abiertos: TorneoAbierto[] = [];
  const enJuego: (TorneoEnJuego & { fechaInicio: Date | null })[] = [];
  const terminados: CampeonDelTorneo[] = [];

  for (const torneo of torneos) {
    const nombre = `${torneo.edicion ?? torneo.nombre} · ${torneo.categoria.nombre}`;
    const fase = faseDelTorneo(torneo.estado);

    if (fase === 'inscripcion') {
      abiertos.push({
        id: torneo.id,
        slugPublico: torneo.slugPublico,
        nombre,
        cierreInscripcion: torneo.cierreInscripcion?.toISOString().slice(0, 10) ?? null,
        precio: torneo.precio.toNumber(),
        cupo: torneo.cupo,
        ocupados: torneo._count.inscripciones,
        tieneListaEspera: torneo.tieneListaEspera,
      });
    } else if (fase === 'terminado' || (torneo.estado === EstadoTorneo.ELIMINATORIAS && seJugaronLasFinales(torneo.partidos))) {
      const ganaron = campeones(torneo.partidos);
      if (!ganaron) continue;
      const termino = torneo.cerradoEn ?? ganaron.jugadaEn;
      terminados.push({
        torneoId: torneo.id,
        nombre,
        termino: termino && diaEnArgentina(termino),
        campeon: ganaron.campeon,
        campeonDelConsuelo: ganaron.campeonDelConsuelo,
      });
    } else {
      const momento = fase as TorneoEnJuego['momento'];
      const van = momento === 'sorteo' ? { jugados: 0, partidos: 0 } : avance(torneo.partidos, momento);
      enJuego.push({ id: torneo.id, nombre, momento, ...van, fechaInicio: torneo.fechaInicio });
    }
  }

  // Los que no tienen lugar, después; sin fecha de cierre, al final de su grupo. Los del mismo día quedan
  // como vinieron: el último creado, primero.
  const lleno = (t: TorneoAbierto) => Number(t.ocupados >= t.cupo);
  abiertos.sort((a, b) => lleno(a) - lleno(b) || (a.cierreInscripcion ?? '9').localeCompare(b.cierreInscripcion ?? '9'));
  enJuego.sort((a, b) => (b.fechaInicio?.getTime() ?? 0) - (a.fechaInicio?.getTime() ?? 0));
  terminados.sort((a, b) => (b.termino ?? '').localeCompare(a.termino ?? ''));

  return {
    nombre: organizacion.nombre,
    slug: organizacion.slug,
    usaRanking: organizacion.usaRanking,
    nombreCuadroConsuelo: nombreCuadroConsuelo(organizacion.nombreCuadroConsuelo),
    categorias: organizacion.categorias.map((c) => c.nombre),
    contactos: organizacion.contactos.map((c) => ({ tipo: c.tipo.toLowerCase() as Contacto['tipo'], valor: c.valor })),
    abiertos,
    enJuego: enJuego.map(({ id, nombre, momento, jugados, partidos }) => ({ id, nombre, momento, jugados, partidos })),
    primeros: ranking.categorias
      .map(({ id, nombre, filas }) => ({
        categoriaId: id,
        categoria: nombre,
        filas: filas
          .filter((f) => f.puntos > 0)
          .slice(0, LOS_PRIMEROS)
          .map(({ jugadorId, puesto, nombre, apellido, puntos }) => ({ jugadorId, puesto, nombre, apellido, puntos })),
      }))
      .filter((c) => c.filas.length > 0),
    campeones: terminados,
  };
}
