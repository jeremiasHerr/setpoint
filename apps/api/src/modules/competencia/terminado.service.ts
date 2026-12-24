import { EstadoTorneo } from '@prisma/client';
import type { TorneoTerminado } from '@setpoint/shared';
import { DEL_PADRON_ACTIVOS } from '../../lib/padron';
import { prisma } from '../../lib/prisma';
import { rankingDelTorneo } from './terminado';

// Lo que suma la página pública cuando ya se jugaron las finales (decisión 222). Sale de la misma
// cuenta que el cierre y no guarda nada. Sin login: ni teléfono ni email.

type TorneoLeido = {
  id: number;
  organizacionId: number;
  categoriaId: number;
  categoria: { suelta: boolean };
  etapaId: number | null;
  estado: EstadoTorneo;
  cerradoEn: Date | null;
};

export async function torneoTerminado(torneo: TorneoLeido, usaRanking: boolean): Promise<TorneoTerminado> {
  const cerrado = torneo.estado === EstadoTorneo.FINALIZADO;
  const comun = { cerrado, cerradoEn: torneo.cerradoEn?.toISOString() ?? null };
  if (!usaRanking || torneo.categoria.suelta) return { ...comun, ranking: null };

  // El filtro por organización es el aislamiento.
  const { organizacionId, categoriaId } = torneo;
  const [jugadores, movimientos, otrosCerrados] = await Promise.all([
    prisma.jugador.findMany({
      where: { organizacionId, ...DEL_PADRON_ACTIVOS, categoriaId },
      select: { id: true, nombre: true, apellido: true },
    }),
    prisma.movimientoRanking.findMany({
      where: { organizacionId, categoriaId },
      select: { id: true, jugadorId: true, etapaId: true, puntos: true, fecha: true, torneoId: true },
    }),
    prisma.torneo.findMany({
      where: { organizacionId, categoriaId, id: { not: torneo.id }, estado: EstadoTorneo.FINALIZADO, etapaId: { not: null } },
      select: { cerradoEn: true },
    }),
  ]);

  return {
    ...comun,
    ranking: rankingDelTorneo({
      usaRanking,
      categoriaSuelta: torneo.categoria.suelta,
      torneo: { id: torneo.id, etapaId: torneo.etapaId, cerrado, cerradoEn: torneo.cerradoEn },
      jugadores,
      movimientos,
      otrosCerrados,
    }),
  };
}
