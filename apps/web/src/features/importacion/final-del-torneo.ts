import {
  entranAlCampeonatoPorElPuestoSiguiente,
  explicarDesempate,
  puestoSiguiente,
  type FilaDeLaZona,
  type Importacion,
  type JugadorDeZona,
  type TorneoCreado,
  type TorneoDetectado,
  type ZonaDetectada,
} from '@setpoint/shared';
import { hojasLeidas } from './decisiones';

// El final de una importación que creó un torneo en curso (decisión 209): el torneo como quedó al
// importarlo, con cada zona al lado del PDF. Es lo que la auditoría guardó en la hoja, no el tablero de
// ahora: lo que se compara es el PDF.

// Si el final es el del torneo: una importación confirmada que creó torneos y no traía planillas de
// ranking. Con ranking en el mismo lote, manda el final del ranking (decisión 208).
export const terminoConTorneos = (importacion: Importacion) =>
  importacion.estado === 'CONFIRMADO' && importacion.torneosCreados.length > 0 && hojasLeidas(importacion).length === 0;

// "Primavera 2026 · Segunda ya está en Setpoint". Con varios, "Tus 2 torneos ya están en Setpoint".
export function tituloDelFinalDelTorneo(importacion: Importacion) {
  const creados = importacion.torneosCreados;
  if (creados.length === 1) return `${creados[0].nombre} · ${creados[0].categoria} ya está en Setpoint`;
  return `Tus ${creados.length} torneos ya están en Setpoint`;
}

export type TotalComparado = 'partidosGanados' | 'difSets' | 'difGames';

export type JugadorDelFinal = {
  clave: number;
  nombre: string;
  apellido: string;
  // El puesto que le da el sistema, que es el que vale, y el de la planilla. null si la planilla no lo dice.
  puesto: number;
  enElPdf: number | null;
  partidosGanados: number;
  difSets: number;
  difGames: number;
  // Lo que la planilla no trae; null en una importación de antes de la decisión 209.
  setsGanados: number | null;
  gamesGanados: number | null;
  // Los totales del PDF que no son los que dan los resultados, con el valor del PDF.
  distintos: Partial<Record<TotalComparado, number>>;
};

export type ZonaDelFinal = {
  nombre: string;
  partidos: number;
  conResultado: number;
  jugadores: JugadorDelFinal[];
  distinta: boolean;
  // Por qué no es como el PDF, una línea por cada cosa: en negrita lo que dice el PDF, después el porqué.
  porQue: { pdf: string; razon: string }[];
};

export type TorneoDelFinal = {
  creado: TorneoCreado;
  // Las zonas de la hoja de la que salió; null si es una importación de antes que no se puede emparejar.
  zonas: ZonaDelFinal[] | null;
  // Si las zonas tienen los sets y games ganados.
  conTabla: boolean;
};

// Como la API nombra la zona: su letra, o su número si la planilla no la dice.
const nombreDeZona = (zona: ZonaDetectada, i: number) => zona.letra ?? String(i + 1);

const conSigno = (n: number) => (n > 0 ? `+${n}` : `${n}`);

const TOTALES: { total: TotalComparado; dice: (n: number) => string; valor: (n: number) => string }[] = [
  { total: 'partidosGanados', dice: (n) => `${n} ${n === 1 ? 'partido ganado' : 'partidos ganados'}`, valor: String },
  { total: 'difSets', dice: (n) => `${conSigno(n)} de diferencia de sets`, valor: conSigno },
  { total: 'difGames', dice: (n) => `${conSigno(n)} de diferencia de games`, valor: conSigno },
];

// Con la fila completa, la frase del tablero y del torneo en vivo (explicarDesempate). El último desempate
// de la auditoría no es el ranking, que todavía no existía, sino el orden de los renglones del PDF.
function razonDelPuesto(arriba: JugadorDeZona, abajo: JugadorDeZona, tablaArriba: FilaDeLaZona | undefined, tablaAbajo: FilaDeLaZona | undefined) {
  const nombres = arriba.apellido === abajo.apellido ? [`${arriba.nombre} ${arriba.apellido}`, `${abajo.nombre} ${abajo.apellido}`] : [arriba.apellido, abajo.apellido];
  if (!tablaArriba || !tablaAbajo) {
    return 'El reglamento también mira los sets y los games ganados, que tu PDF no tiene.';
  }
  if (tablaArriba.desempateConElSiguiente === 'ranking') {
    return `${nombres[0]} y ${nombres[1]} están igualados en partidos, sets y games. El reglamento los separa por el ranking al inicio del torneo, que no estaba: quedan en el orden de los renglones de tu PDF.`;
  }
  const fila = (j: JugadorDeZona, t: FilaDeLaZona) => ({ ...t, nombre: j.nombre, apellido: j.apellido, posicionSiembra: 0, partidosGanados: j.sistema.partidosGanados ?? 0 });
  return explicarDesempate(fila(arriba, tablaArriba), fila(abajo, tablaAbajo), true) ?? '';
}

export function zonaDelFinal(torneo: TorneoDetectado, zona: ZonaDetectada, i: number): ZonaDelFinal {
  const nombre = nombreDeZona(zona, i);
  const { noSeJugaron, noSePudieron } = torneo.partidosSinResultado;
  const sinResultado = [...noSeJugaron, ...noSePudieron].filter((p) => p.zona === nombre).length;

  const ordenados = zona.jugadores.map((j, clave) => ({ j, clave })).sort((a, b) => (a.j.sistema.puesto ?? 0) - (b.j.sistema.puesto ?? 0));
  const jugadores = ordenados.map(({ j, clave }): JugadorDelFinal => {
    const distintos: JugadorDelFinal['distintos'] = {};
    for (const { total } of TOTALES) {
      const pdf = j.planilla[total];
      if (pdf !== null && pdf !== j.sistema[total]) distintos[total] = pdf;
    }
    return {
      clave,
      nombre: j.nombre,
      apellido: j.apellido,
      puesto: j.sistema.puesto ?? clave + 1,
      enElPdf: j.planilla.puesto,
      partidosGanados: j.sistema.partidosGanados ?? 0,
      difSets: j.sistema.difSets ?? 0,
      difGames: j.sistema.difGames ?? 0,
      setsGanados: j.tabla?.setsGanados ?? null,
      gamesGanados: j.tabla?.gamesGanados ?? null,
      distintos,
    };
  });

  const porQue: ZonaDelFinal['porQue'] = [];
  // Un total del PDF que no es el que dan los resultados de su grilla.
  for (const j of jugadores) {
    for (const { total, dice, valor } of TOTALES) {
      const pdf = j.distintos[total];
      if (pdf === undefined) continue;
      porQue.push({ pdf: `En tu PDF, ${j.apellido} tiene ${dice(pdf)}.`, razon: `Con los resultados de su grilla, ${valor(j[total])}.` });
    }
  }
  // Dos que el PDF tiene al revés: uno debajo del otro en el sistema, y en el PDF el de abajo más arriba.
  ordenados.forEach(({ j: arriba }, k) => {
    const abajo = ordenados[k + 1]?.j;
    if (!abajo || arriba.planilla.puesto === null || abajo.planilla.puesto === null || arriba.planilla.puesto < abajo.planilla.puesto) return;
    porQue.push({
      pdf: `Tu PDF tiene a ${arriba.apellido} ${arriba.planilla.puesto}.º y a ${abajo.apellido} ${abajo.planilla.puesto}.º.`,
      razon: razonDelPuesto(arriba, abajo, arriba.tabla, abajo.tabla),
    });
  });

  const distinta = jugadores.some((j) => (j.enElPdf !== null && j.enElPdf !== j.puesto) || Object.keys(j.distintos).length > 0);
  return { nombre, partidos: zona.partidos, conResultado: zona.partidos - sinResultado, jugadores, distinta, porQue };
}

// Cada torneo que creó la importación, con las zonas de su hoja.
export function torneosDelFinal(importacion: Importacion): TorneoDelFinal[] {
  return importacion.torneosCreados.map((creado) => {
    const detectado = importacion.torneos.find((t) => t.hojaId === creado.hojaId && t.zonas.length > 0);
    if (!detectado) return { creado, zonas: null, conTabla: false };
    return {
      creado,
      zonas: detectado.zonas.map((zona, i) => zonaDelFinal(detectado, zona, i)),
      conTabla: detectado.zonas.every((z) => z.jugadores.every((j) => j.tabla !== undefined)),
    };
  });
}

// "7 zonas de 4", o "7 zonas: 5 de 4 y 2 de 3" si no se llenaron todas.
export function cuantasZonas(zonas: ZonaDelFinal[]) {
  const porTamano = new Map<number, number>();
  for (const z of zonas) porTamano.set(z.jugadores.length, (porTamano.get(z.jugadores.length) ?? 0) + 1);
  const tamanos = [...porTamano].sort((a, b) => b[0] - a[0]);
  return { cantidad: zonas.length, tamanos };
}

// "Al Campeonato pasan los 2 primeros y los 2 mejores terceros." Es la cuenta que arma los cuadros.
export function quienesPasan(creado: TorneoCreado, zonas: ZonaDelFinal[]) {
  const n = creado.clasificanPorGrupo;
  const primeros = n === 1 ? 'el primero' : `los ${n} primeros`;
  const mejores = entranAlCampeonatoPorElPuestoSiguiente(
    zonas.map((z) => z.jugadores.length),
    n,
    creado.completarCampeonato,
  );
  if (mejores === 0) return `Al Campeonato pasan ${primeros} de cada zona.`;
  const puesto = puestoSiguiente(n);
  return `Al Campeonato pasan ${primeros} y ${mejores === 1 ? `el mejor ${puesto.singular}` : `los ${mejores} mejores ${puesto.plural}`}.`;
}
