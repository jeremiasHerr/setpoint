import type { Casillero, FilaPropuesta, Importacion, RankingPublico } from '@setpoint/shared';
import { hojasLeidas } from './decisiones';

// El final de una importación con puntos (decisión 208): el ranking como quedó, con la fila de la planilla
// de la que salió cada jugador, para compararlo con el archivo.

export type JugadorImportado = {
  jugadorId: number;
  // Si lo dio de alta esta importación o ya estaba en el padrón.
  nuevo: boolean;
  // Su fila en un Excel o un CSV; en un PDF o un texto pegado, que no muestran la fila, su renglón.
  enLaPlanilla: number;
  nombre: string;
  puesto: number;
  puntos: number;
  casilleros: Casillero[];
};

export type CategoriaImportada = {
  nombre: string;
  // Cómo se llama la columna de la izquierda: la fila que se ve en el Excel o el renglón del PDF.
  rotulo: 'fila' | 'renglón';
  // En el orden del ranking: de más a menos puntos.
  jugadores: JugadorImportado[];
};

// Las filas que quedaron en un jugador, una por jugador: si dos hojas traen al mismo, vale la primera.
function filasConJugador(importacion: Importacion) {
  const porJugador = new Map<number, { fila: FilaPropuesta; conFilaVisible: boolean }>();
  for (const hoja of hojasLeidas(importacion)) {
    for (const fila of hoja.propuesta) {
      if (fila.jugador && !porJugador.has(fila.jugador.id)) porJugador.set(fila.jugador.id, { fila, conFilaVisible: hoja.conFilaVisible });
    }
  }
  return [...porJugador.values()];
}

export type ResumenDelFinal = {
  jugadores: number;
  nuevos: number;
  // Los que entraron sin que nadie los mire; los demás los revisó la organización.
  solos: number;
  // Los torneos del calendario de la planilla, por su nombre en la planilla.
  torneos: string[];
};

export function resumenDelFinal(importacion: Importacion): ResumenDelFinal {
  const filas = filasConJugador(importacion).map(({ fila }) => fila);
  const torneos = new Map<string, string>();
  for (const { etapa } of filas.flatMap((f) => f.casilleros)) {
    const clave = etapa.trim().toLowerCase();
    if (!torneos.has(clave)) torneos.set(clave, etapa.trim());
  }
  return {
    jugadores: filas.length,
    nuevos: filas.filter((f) => f.jugador!.nuevo).length,
    solos: filas.filter((f) => f.revisar === null).length,
    torneos: [...torneos.values()],
  };
}

// Los torneos de la planilla en el orden del calendario del circuito; los que no están, al final.
export function enElOrdenDelCalendario(torneos: string[], calendario: { nombre: string }[]) {
  const orden = (nombre: string) => {
    const i = calendario.findIndex((t) => t.nombre.trim().toLowerCase() === nombre.toLowerCase());
    return i === -1 ? calendario.length : i;
  };
  return [...torneos].sort((a, b) => orden(a) - orden(b));
}

// Cada jugador importado con su lugar en el ranking, agrupado por la categoría en la que figura hoy. Las
// categorías van en el orden de las hojas. Un jugador que ya no figura en el ranking (se dio de baja) no va.
export function categoriasImportadas(importacion: Importacion, ranking: RankingPublico): CategoriaImportada[] {
  const dondeFigura = new Map(ranking.categorias.flatMap((c) => c.filas.map((f) => [f.jugadorId, { categoria: c.nombre, fila: f }] as const)));
  const porCategoria = new Map<string, { visibles: boolean; jugadores: JugadorImportado[] }>();
  for (const { fila, conFilaVisible } of filasConJugador(importacion)) {
    const figura = dondeFigura.get(fila.jugador!.id);
    if (!figura) continue;
    const grupo = porCategoria.get(figura.categoria) ?? { visibles: true, jugadores: [] };
    grupo.visibles &&= conFilaVisible;
    grupo.jugadores.push({
      jugadorId: fila.jugador!.id,
      nuevo: fila.jugador!.nuevo,
      enLaPlanilla: conFilaVisible ? fila.fila : fila.posicion,
      nombre: `${figura.fila.nombre} ${figura.fila.apellido}`,
      puesto: figura.fila.puesto,
      puntos: figura.fila.puntos,
      casilleros: figura.fila.casilleros,
    });
    porCategoria.set(figura.categoria, grupo);
  }
  return [...porCategoria].map(([nombre, { visibles, jugadores }]) => ({
    nombre,
    rotulo: visibles ? 'fila' : 'renglón',
    jugadores: jugadores.sort((a, b) => a.puesto - b.puesto || b.puntos - a.puntos),
  }));
}

// Las categorías del circuito que no tienen ningún punto en el ranking: lo que sigue es importar su planilla.
export function categoriasSinPuntos(ranking: RankingPublico) {
  return ranking.categorias.filter((c) => c.filas.every((f) => f.puntos === 0)).map((c) => c.nombre);
}

// "Tercera", "Segunda y Tercera", en el orden de las hojas.
export function nombresDeCategorias(importacion: Importacion) {
  const nombres = [...new Set(hojasLeidas(importacion).flatMap((h) => (h.categoria ? [h.categoria] : [])))];
  return nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)}` : (nombres[0] ?? null);
}

// "Tu ranking de Tercera ya está en Setpoint". Con varias categorías, en plural.
export function tituloDelFinal(importacion: Importacion) {
  const categorias = new Set(hojasLeidas(importacion).flatMap((h) => (h.categoria ? [h.categoria] : [])));
  const nombres = nombresDeCategorias(importacion);
  if (!nombres) return 'Tu ranking ya está en Setpoint';
  return categorias.size > 1 ? `Tus rankings de ${nombres} ya están en Setpoint` : `Tu ranking de ${nombres} ya está en Setpoint`;
}

// El año de un casillero en dos cifras, como en la planilla: "25".
export const anioCorto = (anio: number) => String(anio % 100).padStart(2, '0');

// Si el final es el del ranking: una importación confirmada que dejó puntos. La que solo creó torneos, o
// solo jugadores sin puntos, sigue con el final de siempre.
export const terminoConPuntos = (importacion: Importacion) =>
  importacion.estado === 'CONFIRMADO' && importacion.movimientos > 0 && hojasLeidas(importacion).length > 0;
