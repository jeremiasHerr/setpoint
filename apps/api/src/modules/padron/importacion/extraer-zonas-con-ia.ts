import { respuestaZonasSchema, type RespuestaZonas } from '@setpoint/shared';
import { MODELO_IMPORTACION as MODELO, pedirJson, type Tokens } from '../../../lib/ia';
import { INSTRUCCIONES_ZONAS } from './prompt-zonas';

export { MODELO };

export type ResultadoExtraccionZonas =
  | { ok: true; respuesta: RespuestaZonas; crudo: string; tokens: Tokens }
  | { ok: false; error: string; crudo?: string; tokens?: Tokens };

// La salida estructurada y el safeParse de Zod de la lectura de zonas, con el mismo modelo que la
// importación del ranking: copia números de una grilla.
export async function extraerZonasConIA(mensaje: string): Promise<ResultadoExtraccionZonas> {
  const resultado = await pedirJson(respuestaZonasSchema, INSTRUCCIONES_ZONAS, mensaje, MODELO);
  if (!resultado.ok) return resultado;
  return { ok: true, respuesta: resultado.datos, crudo: resultado.crudo, tokens: resultado.tokens };
}
