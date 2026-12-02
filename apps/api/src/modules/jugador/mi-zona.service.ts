import { EstadoTorneo, FasePartido } from '@prisma/client';
import { nombreCuadroConsuelo, type RespuestaMiZona } from '@setpoint/shared';
import { perfilDeJugador } from '../../lib/permisos';
import { prisma } from '../../lib/prisma';
import { inscriptosYPartidos, INCLUIR_ZONAS } from '../competencia/posiciones.service';
import { zonasConPosiciones } from '../competencia/posiciones';

// La web, para el link a los cuadros: como los links de los emails.
const WEB_URL = process.env.WEB_URL ?? 'http://localhost:5173';

// Mientras el torneo está en estos estados, la zona del jugador se muestra. En eliminatorias
// ya está cerrada, pero sigue siendo la referencia de cómo llegó a cada cuadro.
const CON_ZONA_EN_JUEGO = [EstadoTorneo.ZONAS_GENERADAS, EstadoTorneo.GRUPOS_EN_CURSO, EstadoTorneo.ELIMINATORIAS];
const ZONA_ABIERTA: EstadoTorneo[] = [EstadoTorneo.ZONAS_GENERADAS, EstadoTorneo.GRUPOS_EN_CURSO];

// La zona del jugador que pregunta (F11). Con torneoId, la de ese torneo (decisión 182). Si no,
// y está en más de uno, la que se está jugando va antes que una ya cerrada; entre iguales, la del
// torneo más nuevo. La tabla sale de la misma cuenta que las posiciones de la organización
// (decisión 019).
export async function miZona(slug: string, usuarioId: number, torneoId?: number): Promise<RespuestaMiZona> {
  const { organizacionId, jugadorId } = await perfilDeJugador(slug, usuarioId);

  const inscripciones = await prisma.inscripcion.findMany({
    where: {
      jugadorId,
      grupo: { not: null },
      torneo: { organizacionId, sorteoConfirmado: true, estado: { in: CON_ZONA_EN_JUEGO } },
    },
    orderBy: { torneoId: 'desc' },
    select: {
      torneoId: true,
      grupo: true,
      torneo: { select: { estado: true, nombre: true, edicion: true, categoria: { select: { nombre: true } } } },
    },
  });
  const torneos = inscripciones.map((i) => ({
    torneoId: i.torneoId,
    nombre: `${i.torneo.edicion ?? i.torneo.nombre} · ${i.torneo.categoria.nombre}`,
    grupo: i.grupo!,
  }));
  const pedida = torneoId === undefined ? undefined : inscripciones.find((i) => i.torneoId === torneoId);
  const inscripcion = pedida ?? inscripciones.find((i) => ZONA_ABIERTA.includes(i.torneo.estado)) ?? inscripciones[0];
  if (!inscripcion) return { zona: null, torneos };
  const grupo = inscripcion.grupo!;

  const [torneo, partidos] = await Promise.all([
    prisma.torneo.findUniqueOrThrow({
      where: { id: inscripcion.torneoId },
      include: { categoria: { select: { nombre: true } }, organizacion: { select: { usaRanking: true, nombreCuadroConsuelo: true } }, ...INCLUIR_ZONAS },
    }),
    prisma.partido.findMany({
      where: { torneoId: inscripcion.torneoId, fase: FasePartido.GRUPOS, grupo },
      orderBy: { id: 'asc' },
      select: {
        id: true,
        jugadorAId: true,
        jugadorBId: true,
        ganadorId: true,
        estado: true,
        fechaAcordada: true,
        fechaLimite: true,
        sets: { select: { gamesA: true, gamesB: true, esSuperTieBreak: true }, orderBy: { numero: 'asc' } },
      },
    }),
  ]);

  const { inscriptos, partidos: partidosDeLaTabla } = inscriptosYPartidos(torneo);
  // Con todas las zonas: los mejores del puesto siguiente se eligen entre todas (decisión 164).
  const zona = zonasConPosiciones(inscriptos, partidosDeLaTabla, torneo).find((z) => z.grupo === grupo)!;
  const limites = partidos.flatMap((p) => (p.fechaLimite ? [p.fechaLimite.getTime()] : []));

  return {
    torneos,
    zona: {
      torneoId: torneo.id,
      nombre: `${torneo.edicion ?? torneo.nombre} · ${torneo.categoria.nombre}`,
      nombreCuadroConsuelo: nombreCuadroConsuelo(torneo.organizacion.nombreCuadroConsuelo),
      grupo,
      usaRanking: torneo.organizacion.usaRanking,
      clasificanPorGrupo: torneo.clasificanPorGrupo,
      tieneComplementaria: torneo.tieneComplementaria,
      completarCampeonato: torneo.completarCampeonato,
      vence: limites.length > 0 ? new Date(Math.max(...limites)).toISOString() : null,
      cerrada: torneo.gruposCerrados,
      enlaceCuadros: `${WEB_URL}/c/${slug}/torneos/${torneo.id}/cuadros`,
      filas: zona.filas,
      // En la fase de grupos los dos jugadores están siempre: los escribe el sorteo.
      partidos: partidos.map((p) => ({
        id: p.id,
        jugadorAId: p.jugadorAId!,
        jugadorBId: p.jugadorBId!,
        ganadorId: p.ganadorId,
        estado: p.estado,
        fechaAcordada: p.fechaAcordada?.toISOString() ?? null,
        sets: p.sets,
      })),
    },
  };
}
