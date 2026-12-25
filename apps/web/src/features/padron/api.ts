import type {
  DatosCorregirCasillero,
  DatosCrearJugador,
  DatosEditarJugador,
  DatosUnirJugadores,
  JugadorGuardado,
  JugadorPadron,
  PuntosDelJugador,
  SimulacionUnion,
  VisitaPadron,
} from '@setpoint/shared';
import { pedir } from '../../lib/api';

export function listarPadron(slug: string) {
  return pedir<JugadorPadron[]>('GET', `/api/organizaciones/${slug}/jugadores`);
}

export function crearJugador(slug: string, datos: DatosCrearJugador) {
  return pedir<JugadorGuardado>('POST', `/api/organizaciones/${slug}/jugadores`, datos);
}

export function editarJugador(slug: string, id: number, datos: DatosEditarJugador) {
  return pedir<JugadorGuardado>('PATCH', `/api/organizaciones/${slug}/jugadores/${id}`, datos);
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

// Qué pasaría al unir al repetido con este jugador, sin escribir nada (decisión 187).
export function simularUnion(slug: string, id: number, otroId: number) {
  return pedir<SimulacionUnion>('GET', `/api/organizaciones/${slug}/jugadores/${id}/unir/${otroId}`);
}

// Pasa al jugador lo del repetido y lo borra (decisión 187).
export function unirJugadores(slug: string, id: number, datos: DatosUnirJugadores) {
  return pedir<JugadorPadron>('POST', `/api/organizaciones/${slug}/jugadores/${id}/unir`, datos);
}

// Guarda que se abrió el padrón y devuelve la visita anterior (decisión 083).
export function registrarVisita(slug: string) {
  return pedir<VisitaPadron>('POST', `/api/organizaciones/${slug}/jugadores/visita`);
}

// Sus casilleros del ranking, y cuáles se pueden corregir a mano (decisión 212).
export function puntosDelJugador(slug: string, id: number) {
  return pedir<PuntosDelJugador>('GET', `/api/organizaciones/${slug}/jugadores/${id}/casilleros`);
}

export function corregirCasillero(slug: string, id: number, etapaId: number, datos: DatosCorregirCasillero) {
  return pedir<PuntosDelJugador>('PUT', `/api/organizaciones/${slug}/jugadores/${id}/casilleros/${etapaId}`, datos);
}
