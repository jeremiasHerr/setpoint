import type { DatosCrearJugador, DatosEditarJugador, JugadorPadron, VisitaPadron } from '@setpoint/shared';
import { pedir } from '../../lib/api';

export function listarPadron(slug: string) {
  return pedir<JugadorPadron[]>('GET', `/api/organizaciones/${slug}/jugadores`);
}

export function crearJugador(slug: string, datos: DatosCrearJugador) {
  return pedir<JugadorPadron>('POST', `/api/organizaciones/${slug}/jugadores`, datos);
}

export function editarJugador(slug: string, id: number, datos: DatosEditarJugador) {
  return pedir<JugadorPadron>('PATCH', `/api/organizaciones/${slug}/jugadores/${id}`, datos);
}

export function desvincularCuenta(slug: string, id: number) {
  return pedir<JugadorPadron>('DELETE', `/api/organizaciones/${slug}/jugadores/${id}/cuenta`);
}

export function generarLink(slug: string, id: number) {
  return pedir<JugadorPadron>('POST', `/api/organizaciones/${slug}/jugadores/${id}/link`);
}

// Vuelve a mandar el mail con sus torneos al email que ya tiene (decisión 174).
export function reenviarInvitacion(slug: string, id: number) {
  return pedir<JugadorPadron>('POST', `/api/organizaciones/${slug}/jugadores/${id}/invitacion`);
}

// Guarda que se abrió el padrón y devuelve la visita anterior (decisión 083).
export function registrarVisita(slug: string) {
  return pedir<VisitaPadron>('POST', `/api/organizaciones/${slug}/jugadores/visita`);
}
