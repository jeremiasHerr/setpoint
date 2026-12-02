import { EstadoTorneo } from '@prisma/client';
import type { EstadoDeLaInscripcion, MomentoDelTorneo } from '@setpoint/shared';

// Lo que no depende de la base en Tus torneos (decisión 182).

const UNA_SEMANA = 7 * 24 * 60 * 60 * 1000;

// En qué momento está el torneo para el jugador. Con las zonas generadas pero sin confirmar, el
// sorteo todavía es un borrador (decisión 014): para el jugador, está por sortearse.
export function momentoDelTorneo(estado: EstadoTorneo, sorteoConfirmado: boolean): MomentoDelTorneo | null {
  switch (estado) {
    case EstadoTorneo.PUBLICADO:
      return 'inscripcion';
    case EstadoTorneo.INSCRIPCIONES_CERRADAS:
      return 'por_sortear';
    case EstadoTorneo.ZONAS_GENERADAS:
      return sorteoConfirmado ? 'en_juego' : 'por_sortear';
    case EstadoTorneo.GRUPOS_EN_CURSO:
    case EstadoTorneo.ELIMINATORIAS:
      return 'en_juego';
    case EstadoTorneo.FINALIZADO:
      return 'terminado';
    default:
      // El borrador no se publicó y el cancelado no se juega.
      return null;
  }
}

export function faseDelTorneo(estado: EstadoTorneo, momento: MomentoDelTorneo): 'zonas' | 'cuadros' | null {
  if (momento !== 'en_juego') return null;
  return estado === EstadoTorneo.ELIMINATORIAS ? 'cuadros' : 'zonas';
}

// Las inscripciones que lo ponen en el torneo: pagada, en curso o esperando. Las demás (vencida,
// cancelada, rechazada, no aprobada, la lista que terminó) son como no haberse anotado.
const CUENTAN: EstadoDeLaInscripcion[] = ['pagada', 'reservando', 'en_lista_espera', 'solicitada', 'aprobada'];

export function inscripcionQueCuenta(estado: EstadoDeLaInscripcion | null): EstadoDeLaInscripcion | null {
  return estado && CUENTAN.includes(estado) ? estado : null;
}

// Si el torneo va en la lista: si está en él, o si tiene la inscripción abierta y se puede anotar.
// Una vez cerrada la inscripción, solo se ve quien llegó a pagar: el resto ya no juega.
export function vaEnLaLista(momento: MomentoDelTorneo, miInscripcion: EstadoDeLaInscripcion | null, puedeAnotarse: boolean) {
  if (momento === 'inscripcion') return miInscripcion !== null || puedeAnotarse;
  return miInscripcion === 'pagada';
}

// Nuevo: con la inscripción abierta, sin anotarse, y publicado hace menos de una semana. El torneo
// no guarda cuándo se publicó: vale cuándo se creó, que en la práctica es el mismo día.
export function esNuevo(momento: MomentoDelTorneo, miInscripcion: EstadoDeLaInscripcion | null, creadoEn: Date, ahora: Date) {
  return momento === 'inscripcion' && miInscripcion === null && ahora.getTime() - creadoEn.getTime() < UNA_SEMANA;
}

const ORDEN: Record<MomentoDelTorneo, number> = { en_juego: 0, inscripcion: 1, por_sortear: 2, terminado: 3 };

// En juego primero, después la inscripción abierta, lo que falta sortear y lo terminado. Dentro de
// cada momento, el más nuevo primero.
export function compararTorneos(a: { momento: MomentoDelTorneo; id: number }, b: { momento: MomentoDelTorneo; id: number }) {
  return ORDEN[a.momento] - ORDEN[b.momento] || b.id - a.id;
}
