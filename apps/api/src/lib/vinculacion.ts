import { EstadoInscripcion, EstadoTorneo, type Prisma, Vinculacion } from '@prisma/client';
import type { ComoSeVinculo } from '@setpoint/shared';

// Lo que comparten el padrón y Revisar vinculación sobre la cuenta de un perfil (decisión 051).

export const COMO_SE_VINCULO: Record<Vinculacion, ComoSeVinculo> = {
  LINK_PERSONAL: 'link_personal',
  BUSQUEDA: 'busqueda',
  PROPUESTA: 'propuesta',
  ORGANIZACION: 'organizacion',
  INVITACION: 'invitacion',
};

// Las inscripciones que todavía cuentan: las pagadas y las reservas vigentes, de torneos que no
// terminaron.
export function inscripcionesVigentes(ahora: Date): Prisma.InscripcionWhereInput {
  return {
    torneo: { estado: { notIn: [EstadoTorneo.FINALIZADO, EstadoTorneo.CANCELADO] } },
    OR: [
      { estado: EstadoInscripcion.PAGADA },
      { estado: EstadoInscripcion.PENDIENTE_PAGO, OR: [{ reservaVence: null }, { reservaVence: { gt: ahora } }] },
    ],
  };
}

// El teléfono que el jugador cargó en la app pasa a su perfil del padrón, y pisa el que haya
// cargado la organización: es más fácil que ella se equivoque con un número ajeno que el dueño con
// el suyo (decisión 177). Se llama al vincular y al guardarlo desde la app. Sin jugadorId, en todos
// sus perfiles. A un circuito que lo sumó por email no le pasa hasta que diga que sí (decisión 230).
export async function pasarTelefonoDeLaCuenta(db: Prisma.TransactionClient, usuarioId: number, jugadorId?: number) {
  const { telefono } = await db.usuario.findUniqueOrThrow({ where: { id: usuarioId }, select: { telefono: true } });
  if (!telefono) return;
  await db.jugador.updateMany({ where: { usuarioId, pasaTelefono: true, ...(jugadorId !== undefined && { id: jugadorId }) }, data: { telefono } });
}
