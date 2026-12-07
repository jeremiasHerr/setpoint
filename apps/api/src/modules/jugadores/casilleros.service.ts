import { MotivoMovimiento, type Prisma } from '@prisma/client';
import type { DatosCorregirCasillero, PuntosDelJugador } from '@setpoint/shared';
import { DEL_PADRON } from '../../lib/padron';
import { organizacionAdministrada } from '../../lib/permisos';
import { prisma } from '../../lib/prisma';
import { ErrorHttp } from '../../middleware/errores';
import { puntosVigentes } from '../ranking/ranking';
import { casillerosDelJugador } from './casilleros';

type Db = Prisma.TransactionClient | typeof prisma;

// Los casilleros del jugador en su categoría de hoy, con lo que hace falta para corregirlos.
// Sin ranking, de baja o sin categoría no tiene casilleros que mostrar.
async function casillerosDe(db: Db, organizacionId: number, jugadorId: number) {
  const [organizacion, jugador] = await Promise.all([
    db.organizacion.findUniqueOrThrow({ where: { id: organizacionId }, select: { usaRanking: true } }),
    db.jugador.findFirst({
      where: { id: jugadorId, organizacionId, ...DEL_PADRON },
      select: { activo: true, categoriaId: true, categoria: { select: { nombre: true } } },
    }),
  ]);
  if (!jugador) throw new ErrorHttp(404, 'JUGADOR_NO_ENCONTRADO');
  if (!organizacion.usaRanking || !jugador.activo || jugador.categoriaId === null || !jugador.categoria) {
    throw new ErrorHttp(409, 'JUGADOR_SIN_RANKING');
  }

  const categoriaId = jugador.categoriaId;
  const [etapas, movimientos] = await Promise.all([
    db.etapa.findMany({ where: { organizacionId, activa: true }, orderBy: { orden: 'asc' }, select: { id: true, nombre: true } }),
    db.movimientoRanking.findMany({
      where: { organizacionId, categoriaId },
      select: { id: true, jugadorId: true, etapaId: true, puntos: true, fecha: true, motivo: true, importacionId: true, detalle: true },
    }),
  ]);

  return {
    categoriaId,
    categoria: jugador.categoria.nombre,
    total: puntosVigentes(movimientos.filter((m) => m.jugadorId === jugadorId)).get(jugadorId) ?? 0,
    casilleros: casillerosDelJugador(jugadorId, etapas, movimientos),
  };
}

function aRespuesta({ categoria, total, casilleros }: Awaited<ReturnType<typeof casillerosDe>>): PuntosDelJugador {
  return { categoria, total, casilleros: casilleros.map(({ correccion: _, ...casillero }) => casillero) };
}

export async function puntosDelJugador(slug: string, usuarioId: number, jugadorId: number) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  return aRespuesta(await casillerosDe(prisma, organizacionId, jugadorId));
}

// Corrige un casillero que vino de la planilla, uno corregido antes o uno vacío (decisión 212). Es un
// movimiento nuevo: el anterior queda guardado, y de ahí sale el "antes".
export async function corregirCasillero(
  slug: string,
  usuarioId: number,
  jugadorId: number,
  etapaId: number,
  { puntos }: DatosCorregirCasillero,
): Promise<PuntosDelJugador> {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);

  return prisma.$transaction(async (tx) => {
    const datos = await casillerosDe(tx, organizacionId, jugadorId);
    const casillero = datos.casilleros.find((c) => c.etapaId === etapaId);
    if (!casillero) throw new ErrorHttp(404, 'CASILLERO_NO_ENCONTRADO');
    // Los de un torneo jugado en Setpoint se corrigen desde el resultado (decisión 055).
    if (!casillero.correccion) throw new ErrorHttp(409, 'CASILLERO_DE_TORNEO');
    if (casillero.puntos === puntos) return aRespuesta(datos);

    await tx.movimientoRanking.create({
      data: {
        organizacionId,
        jugadorId,
        categoriaId: datos.categoriaId,
        etapaId,
        puntos,
        motivo: MotivoMovimiento.AJUSTE_MANUAL,
        detalle: 'Corregido a mano',
        fecha: casillero.correccion.fecha,
        importacionId: casillero.correccion.importacionId,
      },
    });
    return aRespuesta(await casillerosDe(tx, organizacionId, jugadorId));
  });
}
