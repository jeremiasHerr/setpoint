import type { ResumenConvocatoria } from '@setpoint/shared';
import { pedir } from '../../lib/api';

export function listarConvocatorias(slug: string) {
  return pedir<ResumenConvocatoria[]>('GET', `/api/organizaciones/${slug}/torneos`);
}

// La categoría de la tarjeta, o el borrador entero (decisión 189).
export function borrarTorneo(slug: string, id: number) {
  return pedir<null>('DELETE', `/api/organizaciones/${slug}/torneos/${id}`);
}
