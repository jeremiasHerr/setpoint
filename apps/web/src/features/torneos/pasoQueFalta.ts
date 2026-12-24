import type { NavegacionDelTorneo, PestanaDelTorneo } from '@setpoint/shared';

// La pantalla que hay que usar ahora para que se abra la que todavía no. null con el torneo cancelado,
// que ya no sigue.
export function pasoQueFalta({ torneoId, convocatoriaId, estado }: Pick<NavegacionDelTorneo, 'torneoId' | 'convocatoriaId' | 'estado'>): {
  texto: string;
  ruta: string;
  // null si es la edición del torneo, que no es una de las cinco pantallas.
  pantalla: PestanaDelTorneo | null;
} | null {
  switch (estado) {
    case 'cancelado':
      return null;
    case 'borrador':
      return { texto: 'Terminar de armar el torneo', ruta: `/torneos/${convocatoriaId}`, pantalla: null };
    case 'publicado':
      return { texto: 'Ir a Inscripciones', ruta: `/torneos/${torneoId}/inscripciones`, pantalla: 'inscripciones' };
    case 'inscripciones_cerradas':
      return { texto: 'Sortear las zonas', ruta: `/torneos/${torneoId}/sorteo`, pantalla: 'zonas' };
    default:
      return { texto: 'Ver qué falta en el Tablero', ruta: `/torneos/${torneoId}/tablero`, pantalla: 'tablero' };
  }
}
