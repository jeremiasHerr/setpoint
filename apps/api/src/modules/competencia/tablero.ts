// Tablero del torneo (F15): en qué situación está cada partido y qué falta.
// Lógica pura: recibe los partidos ya leídos y el día de hoy. No toca la base.
import { edicionDelTorneo } from '../padron/importacion/torneo-en-curso';
import type { SituacionDelPartido } from '@setpoint/shared';
import type { EstadoPartido } from './clasificacion';

export type PartidoParaElTablero = {
  estado: EstadoPartido;
  jugadorAId: number | null;
  jugadorBId: number | null;
  // Se guarda como la medianoche UTC del último día para jugarlo.
  fechaLimite: Date | null;
  fechaAcordada: Date | null;
};

const CON_RESULTADO: EstadoPartido[] = ['JUGADA', 'WALKOVER', 'ABANDONO', 'DOBLE_WALKOVER']; // el doble W.O. también está resuelto (decisión 135)
const CON_FECHA: EstadoPartido[] = ['ANOTADA', 'CONFIRMADA'];
const UN_DIA = 24 * 60 * 60 * 1000;

const dia = (fecha: Date) => fecha.toISOString().slice(0, 10);

// Días desde hoy ('AAAA-MM-DD', en Argentina) hasta la fecha límite: 0 si vence hoy, -1 si venció ayer.
export function diasHasta(fechaLimite: Date, hoy: string) {
  return Math.round((Date.parse(dia(fechaLimite)) - Date.parse(hoy)) / UN_DIA);
}

// Vencido se calcula, no se guarda: pasó la fecha límite y no tiene resultado (decisión 060).
// Uno con fecha acordada también vence si no se jugó a tiempo. El estado VENCIDA del schema no
// se escribe; si apareciera, cuenta como un partido sin resultado.
//
// Falta cargar (decisión 151): tiene fecha acordada, el día y la hora ya pasaron y no hay resultado.
// Gana sobre vencido: lo que corresponde es pedir el resultado, no dar un W.O. por un partido que
// se acordó jugar. Solo se distingue si se pasa `ahora`; sin él, es vencido o con fecha.
export function situacionDelPartido(partido: PartidoParaElTablero, hoy: string, ahora?: Date): SituacionDelPartido {
  if (CON_RESULTADO.includes(partido.estado)) return 'jugado';
  if (partido.jugadorAId === null || partido.jugadorBId === null) return 'esperando';
  const conFecha = CON_FECHA.includes(partido.estado) || partido.fechaAcordada !== null;
  if (ahora && conFecha && partido.fechaAcordada && partido.fechaAcordada.getTime() < ahora.getTime()) return 'falta_cargar';
  if (partido.fechaLimite && diasHasta(partido.fechaLimite, hoy) < 0) return 'vencido';
  if (CON_FECHA.includes(partido.estado) || partido.fechaAcordada) return 'con_fecha';
  return 'sin_coordinar';
}

// El plazo que corre: la fecha límite más cercana de los partidos que todavía se pueden jugar.
// En la fase de grupos es una sola; en los cuadros, la de la ronda más atrasada. null si no
// queda nada pendiente o ningún partido tiene fecha límite.
export function plazoQueCorre(partidos: PartidoParaElTablero[], hoy: string, ahora?: Date) {
  const pendientes = partidos.filter((p) => {
    const situacion = situacionDelPartido(p, hoy, ahora);
    return situacion !== 'jugado' && situacion !== 'esperando' && p.fechaLimite !== null;
  });
  if (pendientes.length === 0) return null;
  const masCercana = pendientes.reduce((a, b) => (a.fechaLimite! <= b.fechaLimite! ? a : b)).fechaLimite!;
  return { fechaLimite: dia(masCercana), dias: diasHasta(masCercana, hoy) };
}

// Un partido para la tarjeta del inicio: el del tablero, más dónde va en los cuadros. Los de zona
// no tienen cuadro ni ronda.
export type PartidoDelAvance = PartidoParaElTablero & {
  id: number;
  grupo: string | null;
  cuadro: 'CAMPEONATO' | 'COMPLEMENTARIA' | null;
  ronda: number | null;
};

// Cómo viene el torneo, para su tarjeta en el inicio (decisión 080). Con las mismas cuentas que el
// tablero: un vencido o el plazo que corre son lo mismo en las dos pantallas.
export function avanceDelTorneo(partidos: PartidoDelAvance[], hoy: string, ahora?: Date) {
  const situaciones = partidos.map((p) => situacionDelPartido(p, hoy, ahora));
  const cuantos = (situacion: SituacionDelPartido) => situaciones.filter((s) => s === situacion).length;
  const plazo = plazoQueCorre(partidos, hoy, ahora);

  // La ronda que marca el plazo: la del partido de cuadro pendiente que vence primero.
  const marca = plazo
    ? partidos.find(
        (p, i) =>
          p.cuadro !== null &&
          p.fechaLimite !== null &&
          dia(p.fechaLimite) === plazo.fechaLimite &&
          situaciones[i] !== 'jugado' &&
          situaciones[i] !== 'esperando',
      )
    : undefined;
  const ronda = marca
    ? { ronda: marca.ronda!, rondas: Math.max(...partidos.filter((p) => p.cuadro === marca.cuadro).map((p) => p.ronda!)) }
    : null;

  // Lo que dibuja la línea de etapas del inicio (decisión 193): la situación de cada partido, por
  // zona (en orden de letra) y por ronda de cada cuadro, siempre en orden de id.
  const ordenados = partidos
    .map((p, i) => ({ p, situacion: situaciones[i] }))
    .sort((a, b) => a.p.id - b.p.id);

  const porGrupo = new Map<string, SituacionDelPartido[]>();
  for (const { p, situacion } of ordenados) {
    if (p.cuadro !== null || p.grupo === null) continue;
    porGrupo.set(p.grupo, [...(porGrupo.get(p.grupo) ?? []), situacion]);
  }
  const zonas = [...porGrupo.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([grupo, delGrupo]) => ({ grupo, partidos: delGrupo }));

  const cuadros = (['CAMPEONATO', 'COMPLEMENTARIA'] as const).flatMap((cuadro) => {
    const delCuadro = ordenados.filter(({ p }) => p.cuadro === cuadro && p.ronda !== null);
    if (delCuadro.length === 0) return [];
    const maxima = Math.max(...delCuadro.map(({ p }) => p.ronda!));
    const rondas = Array.from({ length: maxima }, (_, i) => delCuadro.filter(({ p }) => p.ronda === i + 1).map(({ situacion }) => situacion));
    return [{ cuadro: cuadro.toLowerCase() as 'campeonato' | 'complementaria', rondas }];
  });

  return { partidos: partidos.length, jugados: cuantos('jugado'), vencidos: cuantos('vencido'), plazo, ronda, zonas, cuadros };
}

// Lo que falta, del plazo más viejo al más nuevo: un vencido hace más días va primero. Sin fecha
// límite, al final. Con el mismo plazo, se respeta el orden en que llegaron (zona, cuadro y ronda).
export function porUrgencia<P extends { dias: number | null }>(partidos: P[]): P[] {
  const dias = (p: P) => p.dias ?? Infinity;
  return [...partidos].sort((a, b) => dias(a) - dias(b));
}

// Los que ya tendrían que haberse jugado, del que hace más que pasó al más reciente.
export function porFechaAcordada<P extends { fechaAcordada: string | null }>(partidos: P[]): P[] {
  return [...partidos].sort((a, b) => (a.fechaAcordada ?? '').localeCompare(b.fechaAcordada ?? ''));
}

// De dónde salió el torneo, para el tablero (decisión 165). El archivo es el de la hoja de zonas que
// lo creó: la que tiene su edición y su categoría. Si no se la encuentra, el de la importación.
export type HojaDeZonas = { archivoNombre: string; resumen: unknown };

export function archivoDelTorneoImportado(
  torneo: { edicion: string | null; categoria: string },
  hojas: HojaDeZonas[],
  archivoDeLaImportacion: string,
): string {
  const igual = (a: string | null | undefined, b: string | null | undefined) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();
  const hoja = hojas.find(({ archivoNombre, resumen }) => {
    const leido = (resumen as { torneo?: Parameters<typeof edicionDelTorneo>[0] & { categoria?: string | null } } | null)?.torneo;
    return !!leido && igual(edicionDelTorneo(leido, archivoNombre), torneo.edicion) && igual(leido.categoria, torneo.categoria);
  });
  return hoja?.archivoNombre ?? archivoDeLaImportacion;
}
