import type { PanelDelCircuito, ResumenConvocatoria } from '@setpoint/shared';
import { pedir } from '../../lib/api';

export function listarConvocatorias(slug: string) {
  return pedir<ResumenConvocatoria[]>('GET', `/api/organizaciones/${slug}/torneos`);
}

// Lo que alimenta el panel «El circuito» del inicio (decisión 193).
export function obtenerPanel(slug: string) {
  return pedir<PanelDelCircuito>('GET', `/api/organizaciones/${slug}/panel`);
}

// La categoría de la fila, o el borrador entero (decisión 189).
export function borrarTorneo(slug: string, id: number) {
  return pedir<null>('DELETE', `/api/organizaciones/${slug}/torneos/${id}`);
}
