import { Cuadro, EstadoPartido, EstadoTorneo } from '@prisma/client';
import type { PanelDelCircuito, PartidoDeLaSemana } from '@setpoint/shared';
import { hoy } from '../../lib/fechas';
import { organizacionAdministrada } from '../../lib/permisos';
import { DEL_PADRON, DEL_PADRON_ACTIVOS } from '../../lib/padron';
import { prisma } from '../../lib/prisma';
import { instanteEnArgentina } from '../coordinacion/coordinacion';
import { tablaDeCategoria } from '../ranking/ranking';

// Los torneos que están en juego: los mismos que el inicio muestra en esa columna (decisión 080).
const EN_JUEGO: EstadoTorneo[] = [EstadoTorneo.ZONAS_GENERADAS, EstadoTorneo.GRUPOS_EN_CURSO, EstadoTorneo.ELIMINATORIAS];
const SIN_RESULTADO_NI_CANCELADA = {
  notIn: [EstadoPartido.JUGADA, EstadoPartido.WALKOVER, EstadoPartido.ABANDONO, EstadoPartido.DOBLE_WALKOVER, EstadoPartido.CANCELADA],
};
const DIAS_DE_LA_SEMANA = 7;

// El día 'AAAA-MM-DD' sumándole días. Son días sin hora: la cuenta en UTC es exacta.
export function sumarDias(dia: string, dias: number) {
  const fecha = new Date(`${dia}T12:00:00.000Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

// Desde las 00:00 de hoy, en Argentina, hasta antes de las 00:00 del día 7 (decisión 193).
export function limitesDeLaSemana(desde: string) {
  return {
    desde: instanteEnArgentina(desde, '00:00'),
    hasta: instanteEnArgentina(sumarDias(desde, DIAS_DE_LA_SEMANA), '00:00'),
  };
}

// El panel «El circuito» del inicio (decisión 193): la semana, los jugadores y el primero de cada
// categoría. Todo filtrado por la organización; las consultas son fijas, no crecen con los torneos.
export async function panelDelCircuito(slug: string, usuarioId: number): Promise<PanelDelCircuito> {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const desde = hoy();
  const limites = limitesDeLaSemana(desde);

  const [partidos, total, conCuenta, sinCategoria, organizacion] = await Promise.all([
    prisma.partido.findMany({
      where: {
        torneo: { organizacionId, estado: { in: EN_JUEGO } },
        estado: SIN_RESULTADO_NI_CANCELADA,
        fechaAcordada: { gte: limites.desde, lt: limites.hasta },
        jugadorAId: { not: null },
        jugadorBId: { not: null },
      },
      orderBy: [{ fechaAcordada: 'asc' }, { id: 'asc' }],
      select: {
        id: true,
        torneoId: true,
        grupo: true,
        cuadro: true,
        ronda: true,
        fechaAcordada: true,
        jugadorA: { select: { nombre: true, apellido: true } },
        jugadorB: { select: { nombre: true, apellido: true } },
        torneo: { select: { nombre: true, categoria: { select: { nombre: true } } } },
      },
    }),
    prisma.jugador.count({ where: { organizacionId, ...DEL_PADRON } }),
    prisma.jugador.count({ where: { organizacionId, ...DEL_PADRON, usuarioId: { not: null } } }),
    prisma.jugador.count({ where: { organizacionId, ...DEL_PADRON, categoriaId: null } }),
    prisma.organizacion.findUniqueOrThrow({ where: { id: organizacionId }, select: { usaRanking: true } }),
  ]);

  // La ronda máxima de cada cuadro, solo de los torneos que aparecen: una consulta para todos.
  const deCuadro = [...new Set(partidos.filter((p) => p.cuadro !== null).map((p) => p.torneoId))];
  const maximas =
    deCuadro.length === 0
      ? []
      : await prisma.partido.groupBy({
          by: ['torneoId', 'cuadro'],
          where: { torneoId: { in: deCuadro }, cuadro: { not: null }, estado: { not: EstadoPartido.CANCELADA } },
          _max: { ronda: true },
        });
  const rondas = new Map(maximas.map((m) => [`${m.torneoId}:${m.cuadro}`, m._max.ronda ?? 0]));

  const semana: PartidoDeLaSemana[] = partidos.map((p) => ({
    partidoId: p.id,
    torneoId: p.torneoId,
    // Como el nombre del listado de torneos: el de la convocatoria y la categoría.
    torneo: `${p.torneo.nombre} · ${p.torneo.categoria.nombre}`,
    grupo: p.cuadro === null ? p.grupo : null,
    cuadro: p.cuadro === Cuadro.CAMPEONATO ? 'campeonato' : p.cuadro === Cuadro.COMPLEMENTARIA ? 'complementaria' : null,
    ronda: p.cuadro && p.ronda ? { ronda: p.ronda, rondas: rondas.get(`${p.torneoId}:${p.cuadro}`) ?? p.ronda } : null,
    fechaAcordada: p.fechaAcordada!.toISOString(),
    // El filtro pide los dos jugadores.
    jugadorA: p.jugadorA!,
    jugadorB: p.jugadorB!,
  }));

  return { desde, semana, jugadores: { total, conCuenta, sinCategoria }, ranking: organizacion.usaRanking ? await primerosPorCategoria(organizacionId) : [] };
}

// El primero de cada categoría del circuito (no las sueltas, decisión 089), en el orden de Tu
// circuito, con el mismo cálculo y desempate que el ranking público.
async function primerosPorCategoria(organizacionId: number): Promise<PanelDelCircuito['ranking']> {
  const [categorias, jugadores, movimientos] = await Promise.all([
    prisma.categoria.findMany({ where: { organizacionId, activa: true, suelta: false }, orderBy: { orden: 'asc' }, select: { id: true, nombre: true } }),
    prisma.jugador.findMany({
      where: { organizacionId, ...DEL_PADRON_ACTIVOS, categoriaId: { not: null } },
      select: { id: true, nombre: true, apellido: true, categoriaId: true },
    }),
    prisma.movimientoRanking.findMany({
      where: { organizacionId },
      select: { id: true, jugadorId: true, categoriaId: true, etapaId: true, puntos: true, fecha: true },
    }),
  ]);

  return categorias.map((categoria) => {
    const deLaCategoria = jugadores.filter((j) => j.categoriaId === categoria.id);
    const ids = new Set(deLaCategoria.map((j) => j.id));
    const suyos = movimientos.filter((m) => m.categoriaId === categoria.id && ids.has(m.jugadorId));
    const [primera] = tablaDeCategoria(deLaCategoria, suyos);
    return {
      categoriaId: categoria.id,
      categoria: categoria.nombre,
      primero: primera && primera.puntos > 0 ? { jugadorId: primera.jugadorId, nombre: primera.nombre, apellido: primera.apellido, puntos: primera.puntos } : null,
    };
  });
}
