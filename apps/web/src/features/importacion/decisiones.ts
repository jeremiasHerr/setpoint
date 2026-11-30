import type { ConfigDeTorneos, DecisionImportacion, FilaPropuesta, HojaImportada, Importacion, TorneoDetectado, ValoresDelTorneo } from '@setpoint/shared';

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
// alguien lo mire.
export function decisionesIniciales(importacion: Importacion): Decisiones {
  const decisiones: Decisiones = {};
  for (const hoja of hojasLeidas(importacion)) {
    const conProblemas = problemasPorFila(hoja);
    for (const f of hoja.propuesta.filter(necesitaRevision)) {
      const base = { hoja: hoja.id, fila: f.fila };
      decisiones[claveDe(hoja.id, f.fila)] = conProblemas.has(f.fila)
        ? { ...base, accion: 'excluir' }
        : f.coincideCon !== null
          ? { ...base, accion: 'vincular', jugadorId: f.coincideCon }
          : { ...base, accion: 'crear' };
    }
  }
  return decisiones;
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

// Se puede crear si se leyó, y no hay nada que lo impida (incluye que ya exista).
export const sePuedeCrearTorneo = (t: TorneoDetectado) => t.estado === 'PROCESADO' && t.error === null && t.impedimento === null;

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
  importacion.torneos.filter((t) => sePuedeCrearTorneo(t) && eleccionDe(t, elecciones).crear);

// Qué falta elegir para poder crear los torneos, o null si no falta nada.
export function loQueFaltaDeLosTorneos(importacion: Importacion, elecciones: EleccionesDeTorneos) {
  for (const t of torneosACrear(importacion, elecciones)) {
    const e = eleccionDe(t, elecciones);
    const sinElegir = t.jugadoresDelTorneo.aRevisar.filter((j) => e.jugadores[j.clave] === undefined);
    if (sinElegir.length > 0) {
      return sinElegir.length === 1
        ? `Falta elegir quién es ${sinElegir[0].enLaPlanilla}`
        : `Falta elegir quiénes son ${sinElegir.length} jugadores`;
    }
    if (partidosParaJugar(t) > 0 && !e.zonasHasta) return 'Falta elegir hasta cuándo se juegan las zonas';
  }
  return null;
}

// Lo que viaja a la API, por id de hoja.
export function aConfigDeTorneos(importacion: Importacion, elecciones: EleccionesDeTorneos): ConfigDeTorneos {
  return Object.fromEntries(
    importacion.torneos.map((t) => {
      const e = eleccionDe(t, elecciones);
      return [String(t.hojaId), { ...e, crear: e.crear && sePuedeCrearTorneo(t) }];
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
