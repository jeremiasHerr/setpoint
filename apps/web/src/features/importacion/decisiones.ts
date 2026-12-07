import {
  calcularFormato,
  jugadoresPorGrupoDeLasZonas,
  edicionDelTorneo,
  sinTildes,
  type ConfigDeTorneos,
  type DecisionImportacion,
  type FilaPropuesta,
  type HojaImportada,
  type Importacion,
  type JugadorPadron,
  type TorneoDetectado,
  type ValoresDelTorneo,
} from '@setpoint/shared';
import { hoy } from '../torneos/texto';

// Por hoja y fila: cada hoja del lote tiene sus filas (decisión 012).
export type Decisiones = Record<string, DecisionImportacion>;

export const claveDe = (hoja: number, fila: number) => `${hoja}:${fila}`;

// Las hojas que se pudieron leer: las que tienen propuesta y entran al confirmar. Una hoja salteada por
// parecer la misma planilla que otra está PENDIENTE: todavía no se leyó (decisión 167).
export const hojasLeidas = (importacion: Importacion) =>
  importacion.hojas.filter((h) => h.estado !== 'ERROR' && h.estado !== 'PENDIENTE');

// El lote trae planillas de zonas y ninguna de ranking: no hay nada que importar ni confirmar todavía.
export const soloZonas = (importacion: Importacion) => importacion.torneos.length > 0 && hojasLeidas(importacion).length === 0;

export type QueSeImporta = 'torneo' | 'planilla';

// Qué se está importando. Sin importación todavía lo dice el parámetro `?para=torneo`; con una, el contenido:
// solo zonas es un torneo, y solo ranking o un lote mixto, una planilla.
export function queSeImporta(importacion: Importacion | undefined, parametro: string | null): QueSeImporta {
  if (importacion) return soloZonas(importacion) ? 'torneo' : 'planilla';
  return parametro === 'torneo' ? 'torneo' : 'planilla';
}

// Problemas de la auditoría de una hoja, agrupados por fila. Los globales (fila null) no van a ninguna.
export function problemasPorFila(hoja: HojaImportada) {
  const porFila = new Map<number, string[]>();
  for (const { fila, detalle } of hoja.problemas) {
    if (fila === null) continue;
    porFila.set(fila, [...(porFila.get(fila) ?? []), detalle]);
  }
  return porFila;
}

// Lo que hay que mirar: lo que la API no pudo importar sola, con su motivo, y todavía no se aplicó
// (decisión 118). Las demás se importan sin preguntar.
export const necesitaRevision = (fila: FilaPropuesta) => fila.revisar !== null && !fila.aplicada;

// Lo que se hace con una fila que se importa sola: vincularla a quien coincide, o darla de alta.
export function decisionSegura(hoja: number, f: FilaPropuesta): DecisionImportacion {
  return f.coincideCon !== null
    ? { hoja, fila: f.fila, accion: 'vincular', jugadorId: f.coincideCon }
    : { hoja, fila: f.fila, accion: 'crear' };
}

// Lo que propone la pantalla para las filas a revisar, antes de que la organización toque nada. Una
// fila con problemas arranca excluida: no se carga un número que no está en la planilla sin que
// alguien lo mire. Tampoco se vincula de entrada a quien está en otra categoría: vincularlo lo pasa a la de
// la planilla y le borra los puntos de la suya (decisión 213), así que arranca quedándose en la suya.
export function decisionesIniciales(importacion: Importacion, padron: JugadorPadron[]): Decisiones {
  const decisiones: Decisiones = {};
  for (const hoja of hojasLeidas(importacion)) {
    const conProblemas = problemasPorFila(hoja);
    for (const f of hoja.propuesta.filter(necesitaRevision)) {
      const base = { hoja: hoja.id, fila: f.fila };
      const sugerido = padron.find((j) => j.id === f.coincideCon);
      const enOtra = sugerido !== undefined && enOtraCategoria(sugerido, hoja.categoria);
      decisiones[claveDe(hoja.id, f.fila)] = conProblemas.has(f.fila) || enOtra
        ? { ...base, accion: 'excluir' }
        : f.coincideCon !== null
          ? { ...base, accion: 'vincular', jugadorId: f.coincideCon }
          : { ...base, accion: 'crear' };
    }
  }
  return decisiones;
}

// Está en otra categoría que la de la planilla. Sin categoría no cuenta: vincularlo solo le asigna una.
export function enOtraCategoria(j: JugadorPadron, categoria: string | null): j is JugadorPadron & { categoria: string } {
  return categoria !== null && j.categoria !== null && sinTildes(j.categoria) !== sinTildes(categoria);
}

// Un jugador juega en una sola categoría (decisión 213). Si aparece en planillas de dos categorías, elegir
// en una fila acomoda las de las otras, que todavía esperan revisión: vincularlo o darlo de alta acá
// deja las otras sin importar, y quedarse en la categoría que ya tiene vincula la fila de esa planilla.
export function acomodarLasOtrasHojas(
  importacion: Importacion,
  padron: JugadorPadron[],
  decisiones: Decisiones,
  decision: DecisionImportacion,
): Decisiones {
  const hojas = hojasLeidas(importacion);
  const hoja = hojas.find((h) => h.id === decision.hoja);
  const fila = hoja?.propuesta.find((f) => f.fila === decision.fila);
  if (!hoja || !fila) return decisiones;

  const nombre = (f: FilaPropuesta) => sinTildes(`${f.nombre} ${f.apellido}`).replace(/\s+/g, ' ');
  const quien = new Set([fila.coincideCon, decision.accion === 'vincular' ? decision.jugadorId : null].filter((id) => id != null));
  const esElMismo = (f: FilaPropuesta) => (f.coincideCon !== null && quien.has(f.coincideCon)) || nombre(f) === nombre(fila);
  const sugerido = padron.find((j) => j.id === fila.coincideCon);

  const nuevas = { ...decisiones };
  for (const otra of hojas) {
    if (otra.id === hoja.id || !otra.categoria || !hoja.categoria || sinTildes(otra.categoria) === sinTildes(hoja.categoria)) continue;
    for (const f of otra.propuesta.filter((f) => necesitaRevision(f) && esElMismo(f))) {
      const base = { hoja: otra.id, fila: f.fila };
      if (decision.accion !== 'excluir') nuevas[claveDe(otra.id, f.fila)] = { ...base, accion: 'excluir' };
      else if (sugerido?.categoria && sinTildes(sugerido.categoria) === sinTildes(otra.categoria)) {
        nuevas[claveDe(otra.id, f.fila)] = { ...base, accion: 'vincular', jugadorId: sugerido.id };
      }
    }
  }
  return nuevas;
}

// "10 · 15 · 50 · 15 · 75 = 165", como en la planilla.
export function casillerosComoTexto(fila: FilaPropuesta) {
  const puntos = fila.casilleros.map((c) => c.puntos);
  const total = puntos.reduce((suma, p) => suma + p, 0);
  return `${puntos.join(' · ')} = ${total}`;
}

// Cada etapa con el año que se le asignó, en el orden de la planilla: "Verano 2026".
export function casillerosLeidos(propuesta: FilaPropuesta[]) {
  const vistos = new Set<string>();
  for (const f of propuesta) for (const c of f.casilleros) vistos.add(`${c.etapa} ${c.anio}`);
  return [...vistos];
}

// --- Los torneos de las planillas de zonas ---

// Lo que se edita de cada torneo antes de crearlo (por id de hoja), y a quién corresponde cada jugador a
// revisar: el id del jugador del padrón, o 'nuevo'. Sin elegir, no está en `jugadores`.
export type EleccionDeTorneo = ValoresDelTorneo & { jugadores: Record<string, 'nuevo' | number> };
export type EleccionesDeTorneos = Record<number, EleccionDeTorneo>;

// El torneo que ya existe con esta edición y la categoría elegida (o la que dice la planilla), si hay uno:
// no se crea otro encima (decisión 170).
export function torneoQueYaExiste(t: TorneoDetectado, e?: Pick<EleccionDeTorneo, 'categoria'>) {
  const categoria = (e?.categoria ?? t.categoria)?.trim().toLowerCase();
  return categoria ? (t.yaExisten.find((x) => x.categoria.toLowerCase() === categoria) ?? null) : null;
}

// Se puede crear si se leyó, no hay nada que lo impida y no existe ya. Que ya exista no es un impedimento
// de la planilla sino de lo elegido: la categoría se puede cambiar.
export const sePuedeCrearTorneo = (t: TorneoDetectado, e?: Pick<EleccionDeTorneo, 'categoria'>) =>
  t.estado === 'PROCESADO' && t.error === null && (t.impedimento === null || t.yaExiste) && torneoQueYaExiste(t, e) === null;

export const eleccionInicial = (t: TorneoDetectado): EleccionDeTorneo => ({
  ...t.porDefecto,
  crear: sePuedeCrearTorneo(t),
  jugadores: {},
});

// Los partidos que se crean sin resultado: los que no se jugaron y los que no se pudieron cargar.
export const partidosParaJugar = (t: TorneoDetectado) => t.partidosSinResultado.sinJugar + t.partidosSinResultado.noSePudieron.length;

export const eleccionDe = (t: TorneoDetectado, elecciones: EleccionesDeTorneos) => elecciones[t.hojaId] ?? eleccionInicial(t);

// Los torneos que se van a crear con lo que se eligió.
export const torneosACrear = (importacion: Importacion, elecciones: EleccionesDeTorneos) =>
  importacion.torneos.filter((t) => sePuedeCrearTorneo(t, eleccionDe(t, elecciones)) && eleccionDe(t, elecciones).crear);

// Del circuito, lo que hace falta para elegir la categoría y el torneo del calendario de un torneo importado.
export type CircuitoDelTorneo = { categorias: string[]; etapas: string[]; usaRanking: boolean; puntosCampeon: number };

// Lo que falta elegir de un torneo para poder crearlo, de a una cosa. `texto` es lo que dice la caja
// «Antes de crearlo», `pie` lo que dice el pie de la página, y `campo` el id del campo al que lleva.
export type LoQueFalta = { texto: string; pie: string; campo: string };

export function faltaDelTorneo(t: TorneoDetectado, e: EleccionDeTorneo): LoQueFalta[] {
  const falta: LoQueFalta[] = [];
  const id = `torneo-${t.hojaId}`;

  if (!t.categoria && !e.categoria) falta.push({ texto: 'Elegí la categoría', pie: 'Falta elegir la categoría', campo: `${id}-categoria` });

  const sinElegir = t.jugadoresDelTorneo.aRevisar.filter((j) => e.jugadores[j.clave] === undefined);
  if (sinElegir.length > 0) {
    const otros = sinElegir.length - 1;
    falta.push({
      texto: `Elegí quién es ${sinElegir[0].enLaPlanilla}${otros > 0 ? `, y ${otros} más` : ''}`,
      pie: sinElegir.length === 1 ? `Falta elegir quién es ${sinElegir[0].enLaPlanilla}` : `Falta elegir quiénes son ${sinElegir.length} jugadores`,
      campo: `${id}-jugador-${sinElegir[0].clave}`,
    });
  }

  if (partidosParaJugar(t) > 0 && (!e.zonasHasta || e.zonasHasta < hoy())) {
    falta.push({
      texto: e.zonasHasta ? 'Elegí una fecha de hoy en adelante para las zonas' : 'Elegí hasta cuándo se juegan las zonas',
      pie: e.zonasHasta ? 'Falta elegir una fecha de hoy en adelante para las zonas' : 'Falta elegir hasta cuándo se juegan las zonas',
      campo: `${id}-hasta`,
    });
  }
  return falta;
}

// Todo lo que falta para crear los torneos que se van a crear, torneo por torneo. Vacía si no falta nada.
export const loQueFaltaDeLosTorneos = (importacion: Importacion, elecciones: EleccionesDeTorneos): LoQueFalta[] =>
  torneosACrear(importacion, elecciones).flatMap((t) => faltaDelTorneo(t, eleccionDe(t, elecciones)));

// Suma días a 'AAAA-MM-DD' en UTC, para que no se corra por zona horaria.
function sumarDias(dia: string, dias: number) {
  const fecha = new Date(`${dia}T00:00:00.000Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

// El día que arrancaron las zonas: el plazo cuenta hacia atrás desde «Las zonas se juegan hasta». null sin esa fecha.
export const inicioDeLasZonas = (e: Pick<EleccionDeTorneo, 'zonasHasta' | 'plazoGruposDias'>) =>
  e.zonasHasta ? sumarDias(e.zonasHasta, -(e.plazoGruposDias - 1)) : null;

// Cómo queda el torneo con lo elegido: la misma cuenta de Nuevo torneo. Las zonas terminan el día de
// «Las zonas se juegan hasta», y de ahí cuentan los cuadros.
export const formatoDelTorneo = (t: TorneoDetectado, e: EleccionDeTorneo) =>
  calcularFormato({
    cantidadGrupos: t.zonas.length,
    jugadoresPorGrupo: jugadoresPorGrupoDeLasZonas(t.zonas.map((z) => z.jugadores.length)),
    clasificanPorGrupo: e.clasificanPorGrupo,
    tieneComplementaria: e.tieneComplementaria,
    completarCampeonato: e.completarCampeonato,
    plazoGruposDias: e.plazoGruposDias,
    plazoPorRondaDias: e.plazoPorRondaDias,
    fechaInicio: inicioDeLasZonas(e),
  });

// "Verano 2026 · Tercera", como se va a llamar el torneo.
export const nombreDelTorneo = (t: TorneoDetectado, categoria: string | null) =>
  [edicionDelTorneo(t, t.archivoNombre), categoria].filter(Boolean).join(' · ');

// Lo que viaja a la API, por id de hoja.
export function aConfigDeTorneos(importacion: Importacion, elecciones: EleccionesDeTorneos): ConfigDeTorneos {
  return Object.fromEntries(
    importacion.torneos.map((t) => {
      const e = eleccionDe(t, elecciones);
      return [String(t.hojaId), { ...e, crear: e.crear && sePuedeCrearTorneo(t, e) }];
    }),
  );
}

// El circuito con lo que crean los torneos que se van a crear: su categoría y su torneo del calendario.
export function creaConTorneos(crea: Importacion['crea'], torneos: TorneoDetectado[]): Importacion['crea'] {
  const sinRepetir = (nombres: string[]) => nombres.filter((n, i) => nombres.findIndex((o) => o.toLowerCase() === n.toLowerCase()) === i);
  return {
    ...crea,
    categorias: sinRepetir([...crea.categorias, ...torneos.flatMap((t) => (t.categoria && !t.categoriaExiste ? [t.categoria] : []))]),
    etapas: sinRepetir([...crea.etapas, ...torneos.flatMap((t) => (t.etapa && !t.etapaExiste ? [t.etapa] : []))]),
  };
}

// Lo que dice el formulario, y la API cuando se entera después, del mismo archivo elegido dos veces.
export const textoDeArchivoRepetido = (nombre: string) => `Elegiste dos veces el mismo archivo: ${nombre}. Sacá uno para seguir`;

async function huella(archivo: File) {
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', await archivo.arrayBuffer()))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// El nombre del segundo archivo con el mismo contenido que uno anterior, o null (decisión 167). Solo se
// leen los que pesan lo mismo: con otro tamaño no pueden ser iguales. Sin `crypto.subtle` (una página
// sin https), alcanza con el mismo nombre y el mismo tamaño.
export async function primerArchivoRepetido(archivos: File[]): Promise<string | null> {
  const vistos = new Set<string>();
  for (const [i, archivo] of archivos.entries()) {
    const igualTamanio = archivos.some((otro, j) => j !== i && otro.size === archivo.size);
    const clave = !igualTamanio ? `${archivo.size}:${i}` : crypto.subtle ? `${archivo.size}:${await huella(archivo)}` : `${archivo.size}:${archivo.name}`;
    if (vistos.has(clave)) return archivo.name;
    vistos.add(clave);
  }
  return null;
}
