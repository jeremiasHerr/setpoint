import type {
  DatosAplicarImportacion,
  DatosConfirmarImportacion,
  Importacion,
  ImportacionDelHistorial,
  ResultadoConfirmacion,
  ResultadoDeshacer,
} from '@setpoint/shared';
import { pedir } from '../../lib/api';

const base = (slug: string) => `/api/organizaciones/${slug}/importaciones`;

// Tarda ~20 s: la API lee la planilla con IA antes de responder.
// Hasta 10 archivos por vez (decisión 012). Sin categoría, la API toma la que diga cada planilla
// (decisión 011). En lugar de archivos, puede ir el ranking pegado como texto (decisión 141).
export function subirPlanilla(slug: string, archivos: File[], texto: string | null, categoria: string | null) {
  const datos = new FormData();
  if (categoria) datos.append('categoria', categoria);
  if (texto) datos.append('texto', texto);
  for (const archivo of archivos) datos.append('archivos', archivo);
  return pedir<Importacion>('POST', base(slug), datos);
}

// Las últimas importaciones de la organización, para volver a una desde Jugadores (decisión 171).
export function listarImportaciones(slug: string) {
  return pedir<ImportacionDelHistorial[]>('GET', base(slug));
}

export function obtenerImportacion(slug: string, id: number) {
  return pedir<Importacion>('GET', `${base(slug)}/${id}`);
}

// Crea lo que falta en el circuito e importa las filas seguras (decisión 118).
export function aplicarImportacion(slug: string, id: number, datos: DatosAplicarImportacion) {
  return pedir<Importacion>('POST', `${base(slug)}/${id}/aplicar`, datos);
}

export function deshacerImportacion(slug: string, id: number) {
  return pedir<ResultadoDeshacer>('POST', `${base(slug)}/${id}/deshacer`);
}

// Lo que borraría deshacer, sin deshacer nada (decisión 171).
export function simularDeshacer(slug: string, id: number) {
  return pedir<ResultadoDeshacer>('GET', `${base(slug)}/${id}/deshacer`);
}

export function confirmarImportacion(slug: string, id: number, datos: DatosConfirmarImportacion) {
  return pedir<ResultadoConfirmacion>('POST', `${base(slug)}/${id}/confirmar`, datos);
}

// Lee con IA una hoja que se salteó por parecer la misma planilla que otra del lote (decisión 167).
// Tarda lo que una subida: la API la lee con IA antes de responder.
export function leerHojaSalteada(slug: string, id: number, hojaId: number) {
  return pedir<Importacion>('POST', `${base(slug)}/${id}/hojas/${hojaId}/leer`);
}

export function descartarImportacion(slug: string, id: number) {
  return pedir<Importacion>('POST', `${base(slug)}/${id}/descartar`);
}

// Solo las que no dejaron nada en el circuito: las confirmadas y aplicadas se deshacen (decisión 203).
export function borrarImportacion(slug: string, id: number) {
  return pedir<null>('DELETE', `${base(slug)}/${id}`);
}

export function limpiarImportaciones(slug: string) {
  return pedir<{ borradas: number }>('DELETE', base(slug));
}
