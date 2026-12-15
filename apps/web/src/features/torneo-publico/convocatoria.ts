import type { TorneoPublico } from '@setpoint/shared';
import { hoy } from '../torneos/texto';

// 'AAAA-MM-DD' -> "viernes 26 de septiembre" (design.md §8, fecha larga). Se arma al mediodía
// para que la zona horaria no la corra de día.
const fechaLarga = new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' });
export function diaLargo(fecha: string) {
  return fechaLarga.format(new Date(`${fecha}T12:00:00`)).replace(',', '');
}

// "Cierra el viernes 26 de septiembre" de una inscripción abierta. La cierra la organización, y puede
// seguir abierta después de la fecha: ahí dice "Cerraba" (decisión 174).
export function cuandoCierra(fecha: string) {
  return `${fecha < hoy() ? 'Cerraba' : 'Cierra'} el ${diaLargo(fecha)}`;
}

const pesos = new Intl.NumberFormat('es-AR');
export function importe(precio: number) {
  return `$${pesos.format(precio)}`;
}

// "8 zonas de 4 · dos cuadros"
export function formato(torneo: TorneoPublico) {
  const zonas = torneo.cantidadGrupos === 1 ? '1 zona' : `${torneo.cantidadGrupos} zonas`;
  return `${zonas} de ${torneo.jugadoresPorGrupo} · ${torneo.tieneCuadroConsuelo ? 'dos cuadros' : 'un cuadro'}`;
}

export function lugaresLibres(torneo: Pick<TorneoPublico, 'cupo' | 'ocupados'>) {
  return Math.max(torneo.cupo - torneo.ocupados, 0);
}

// Con el cupo lleno de un torneo abierto, si tiene lista de espera, quien llega se anota ahí
// (decisión 081). Null si hay lugar, si ya cerró o si no hay lista.
export function listaConLugarLleno(torneo: TorneoPublico) {
  return torneo.inscripcion === 'abierta' && lugaresLibres(torneo) === 0 ? torneo.listaDeEspera : null;
}

// Lo que dice el botón que lleva a inscribirse, el mismo en la página del torneo y en la previa.
export function textoDeInscripcion(torneo: TorneoPublico, enLista: boolean) {
  if (enLista) return 'Anotarme en la lista de espera';
  return torneo.precio === 0 ? 'Inscribirme' : 'Inscribirme y pagar';
}
