// La planilla de zonas, de la grilla al torneo detectado: extraer con IA, auditar y, si hace falta,
// reintentar una vez con los problemas globales como feedback, como la importación del ranking. No
// toca la base.
import type { RespuestaZonas, TorneoDetectado } from '@setpoint/shared';
import { auditarZonas, type AuditoriaZonas } from './auditar-zonas';
import { extraerZonasConIA, MODELO, type ResultadoExtraccionZonas } from './extraer-zonas-con-ia';
import type { Grilla } from './leer-grilla-zonas';
import { armarMensajeZonas, VERSION_PROMPT_ZONAS } from './prompt-zonas';

type Tokens = { entrada: number; salida: number };

export type ContextoZonas = { archivo: string; etapas: string[]; categorias: string[]; hoy: Date };

type Comun = { crudos: string[]; modelo: string; versionPrompt: string; tokens: Tokens; intentos: number };

// Lo que sabe el código del torneo, sin lo que depende de la base (la hoja y si ya existe en el circuito).
export type TorneoLeido = Omit<
  TorneoDetectado,
  'hojaId' | 'archivoNombre' | 'estado' | 'error' | 'categoriaExiste' | 'etapaExiste' | 'yaExiste' | 'yaExisten' | 'impedimento' | 'porDefecto' | 'partidosSinResultado' | 'jugadoresDelTorneo'
>;

export type ResultadoZonas =
  | ({ ok: true; respuesta: RespuestaZonas; auditoria: AuditoriaZonas; torneo: TorneoLeido } & Comun)
  | ({ ok: false; error: string; auditoria?: AuditoriaZonas } & Comun);

const MAXIMO_INTENTOS = 2;

async function intentar(mensaje: string): Promise<ResultadoExtraccionZonas> {
  try {
    return await extraerZonasConIA(mensaje);
  } catch (err) {
    return { ok: false, error: `Falló la llamada a la IA: ${err instanceof Error ? err.message : String(err)}` };
  }
}

const sinVacio = (texto: string | null) => texto?.trim() || null;

// El torneo con lo que se mostró: la cuenta de zonas y partidos, y el título.
export function armarTorneo(grilla: Grilla, respuesta: RespuestaZonas, auditoria: AuditoriaZonas): TorneoLeido {
  const { zonas } = auditoria;
  return {
    titulo: grilla.titulo,
    edicion: sinVacio(respuesta.edicion),
    categoria: sinVacio(respuesta.categoria),
    etapa: sinVacio(respuesta.etapa),
    anio: respuesta.anio,
    cantidadDeZonas: zonas.length,
    jugadores: zonas.reduce((suma, z) => suma + z.jugadores.length, 0),
    partidos: zonas.reduce((suma, z) => suma + z.partidos, 0),
    jugados: zonas.reduce((suma, z) => suma + z.jugados, 0),
    mejoresTerceros: grilla.mejoresTerceros,
    mejoresCuartos: grilla.mejoresCuartos,
    zonasSeguras: zonas.filter((z) => z.estado === 'segura').length,
    zonasARevisar: zonas.filter((z) => z.estado === 'para_revisar').length,
    problemas: auditoria.globales,
    zonas,
  };
}

// Una planilla de zonas, con su propia llamada, su auditoría y su reintento. Los problemas de una zona
// no se reintentan: los resuelve la persona.
export async function procesarZonas(grilla: Grilla, { archivo, etapas, categorias, hoy }: ContextoZonas): Promise<ResultadoZonas> {
  const mensaje = armarMensajeZonas({ archivo, grilla, etapas, categorias, hoy });
  const comun: Comun = { crudos: [], modelo: MODELO, versionPrompt: VERSION_PROMPT_ZONAS, tokens: { entrada: 0, salida: 0 }, intentos: 0 };
  let feedback: string[] = [];
  let auditoria: AuditoriaZonas | undefined;

  while (comun.intentos < MAXIMO_INTENTOS) {
    const conFeedback = feedback.length === 0 ? mensaje : `${mensaje}\n\nTu respuesta anterior tuvo estos problemas:\n${feedback.map((p) => `- ${p}`).join('\n')}`;
    const resultado = await intentar(conFeedback);
    comun.intentos++;
    if (resultado.crudo !== undefined) comun.crudos.push(resultado.crudo);
    if (resultado.tokens) {
      comun.tokens.entrada += resultado.tokens.entrada;
      comun.tokens.salida += resultado.tokens.salida;
    }
    if (!resultado.ok) {
      feedback = [resultado.error];
      auditoria = undefined;
      continue;
    }

    auditoria = auditarZonas(grilla, resultado.respuesta);
    if (auditoria.globales.length === 0) {
      return { ok: true, respuesta: resultado.respuesta, auditoria, torneo: armarTorneo(grilla, resultado.respuesta, auditoria), ...comun };
    }
    feedback = auditoria.globales;
  }

  return { ok: false, error: feedback.join('. '), auditoria, ...comun };
}
