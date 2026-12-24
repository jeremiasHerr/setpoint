import type { TorneoDelJugador } from '@setpoint/shared';
import { diaDelCalendario } from '../../lib/fechas';
import { colores } from '../../lib/tokens';

// Cómo se cuenta cada torneo en Tus torneos (decisión 182). El color de la marca dice el momento,
// como las columnas del inicio de la web: inscripción en lona, en juego en azul y terminado en gris.

export function marcaDelMomento(torneo: TorneoDelJugador) {
  switch (torneo.momento) {
    case 'inscripcion':
      return colores.lona;
    case 'en_juego':
      return colores.azul;
    case 'por_sortear':
      return colores.amarilloClaro;
    default:
      return colores.pizarra400;
  }
}

// "En juego · zonas", "Inscripción abierta", "Por sortear", "Terminado".
export function rotuloDelMomento(torneo: TorneoDelJugador) {
  switch (torneo.momento) {
    case 'inscripcion':
      return 'Inscripción abierta';
    case 'por_sortear':
      return 'Por sortear';
    case 'en_juego':
      return torneo.fase === 'cuadros' ? 'En juego · cuadros' : 'En juego · zonas';
    default:
      return 'Terminado';
  }
}

// Lo que le importa de su lugar en el torneo, en una línea.
export function detalleDelTorneo(torneo: TorneoDelJugador) {
  const cierre = torneo.cierreInscripcion ? `cierra el ${diaDelCalendario(torneo.cierreInscripcion)}` : null;
  switch (torneo.miInscripcion) {
    case 'pagada':
      if (torneo.momento === 'inscripcion') return cierre ? `Pagaste · ${cierre}` : 'Pagaste';
      if (torneo.momento === 'por_sortear') return 'Pagaste · falta el sorteo';
      if (torneo.momento === 'terminado') return 'Lo jugaste';
      return torneo.grupo ? `Zona ${torneo.grupo}` : 'Estás inscripto';
    case 'reservando':
      return 'Tenés un lugar reservado: falta pagar';
    case 'en_lista_espera':
      return 'Estás en la lista de espera';
    case 'solicitada':
      return 'Pediste anotarte: falta que te aprueben';
    case 'aprobada':
      return 'Te aprobaron: falta pagar';
    default:
      return cierre ? `${torneo.ocupados} de ${torneo.cupo} · ${cierre}` : `${torneo.ocupados} de ${torneo.cupo} lugares`;
  }
}

// "$ 45.000", o "Gratis". A mano, como las fechas, sin depender de Intl.
export function precio(monto: number) {
  if (monto === 0) return 'Gratis';
  return `$ ${Math.round(monto)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}
