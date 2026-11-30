// La planilla de zonas de un torneo en curso, como la exporta POLENTA a PDF: una grilla por zona, con
// los nombres de los jugadores en el encabezado, un renglón por jugador con el resultado de cada cruce
// y, al final del renglón, los cuatro totales. Con el texto y su posición se rearma la grilla: cada
// celda va a su columna aunque esté vacía. Lógica pura sobre los trozos, para probarla sin un PDF.
import { renglones, type Trozo } from './leer-pdf';

// Los totales, en el orden de la planilla.
export const ENCABEZADOS_DE_TOTALES = ['Partidos ganados', 'Dif SET', 'Dif game', 'Puesto'] as const;

export type FilaDeGrilla = {
  nombre: string;
  // Una por columna del encabezado, null si está vacía (la diagonal también).
  celdas: (string | null)[];
  // Partidos ganados, Dif SET, Dif game y Puesto, tal como están escritos.
  totales: (string | null)[];
};

export type ZonaDeGrilla = {
  // La letra suelta que está a la izquierda del renglón de uno de los jugadores.
  letra: string | null;
  // Los nombres del encabezado, en el orden de las columnas.
  encabezado: string[];
  filas: FilaDeGrilla[];
};

export type Grilla = {
  titulo: string;
  zonas: ZonaDeGrilla[];
  // Si la planilla trae las tablas que comparan a los terceros y a los cuartos de cada zona.
  mejoresTerceros: boolean;
  mejoresCuartos: boolean;
};

const normal = (texto: string) => texto.trim().toLowerCase().replace(/\s+/g, ' ');
const ENCABEZADOS = ENCABEZADOS_DE_TOTALES.map(normal);
const centro = (t: Trozo) => (t.x0 + t.x1) / 2;

function encabezadosDeTotales(linea: Trozo[]) {
  return ENCABEZADOS.map((e) => linea.find((t) => normal(t.texto) === e));
}

// Un renglón de encabezado de zona tiene los cuatro rótulos de los totales.
const esEncabezado = (linea: Trozo[]) => encabezadosDeTotales(linea).every((t) => t !== undefined);

export function esPlanillaDeZonas(trozos: Trozo[]) {
  return renglones(trozos).some(esEncabezado);
}

// El índice de la columna cuyo centro está más cerca. Las celdas están centradas en su columna, y su
// ancho cambia con el marcador ("6/1 6/3" empieza más a la derecha que "7/5 2/6 10/9"): se compara el
// centro del texto, no su borde.
function masCercana(trozo: Trozo, centros: number[]) {
  const c = centro(trozo);
  let mejor = 0;
  centros.forEach((x, i) => {
    if (Math.abs(x - c) < Math.abs(centros[mejor] - c)) mejor = i;
  });
  return mejor;
}

function leerZona(encabezado: Trozo[], renglonesDeJugadores: Trozo[][]): ZonaDeGrilla {
  const rotulos = encabezadosDeTotales(encabezado) as Trozo[];
  const nombres = encabezado.filter((t) => !rotulos.includes(t));
  const centrosNombres = nombres.map(centro);
  const centrosTotales = rotulos.map(centro);
  // Nombres y totales se ubican en un solo eje: la columna más cercana de las dos listas.
  const columnas = [...centrosNombres, ...centrosTotales];

  let letra: string | null = null;
  const filas = renglonesDeJugadores.map((linea): FilaDeGrilla => {
    let resto = linea;
    // La letra de la zona es un texto suelto a la izquierda del nombre.
    if (resto.length > 1 && /^[A-Za-z]$/.test(resto[0].texto)) {
      letra ??= resto[0].texto.toUpperCase();
      resto = resto.slice(1);
    }
    const [nombre, ...demas] = resto;
    const celdas: (string | null)[] = nombres.map(() => null);
    const totales: (string | null)[] = rotulos.map(() => null);
    for (const trozo of demas) {
      const i = masCercana(trozo, columnas);
      const lugar = i < nombres.length ? celdas : totales;
      const j = i < nombres.length ? i : i - nombres.length;
      // Dos textos en la misma columna se juntan: la auditoría los va a marcar.
      lugar[j] = lugar[j] === null ? trozo.texto : `${lugar[j]} ${trozo.texto}`;
    }
    return { nombre: nombre?.texto ?? '', celdas, totales };
  });

  return { letra, encabezado: nombres.map((t) => t.texto), filas };
}

// Rearma la grilla de todas las zonas a partir de los trozos de texto. null si no es una planilla de
// zonas. Cada encabezado de zona abre una; le siguen tantos renglones como nombres tiene.
export function grillaDeTrozos(trozos: Trozo[]): Grilla | null {
  const lineas = renglones(trozos);
  const inicios = lineas.flatMap((l, i) => (esEncabezado(l) ? [i] : []));
  if (inicios.length === 0) return null;

  // Todo lo que está antes de la primera zona es el título; "ZONA" suelto es un rótulo de la columna
  // de letras.
  const titulo = lineas
    .slice(0, inicios[0])
    .flat()
    .filter((t) => normal(t.texto) !== 'zona')
    .map((t) => t.texto)
    .join(' ');

  const zonas = inicios.map((inicio, k) => {
    const encabezado = lineas[inicio];
    const cantidad = encabezado.length - ENCABEZADOS.length;
    const hasta = Math.min(inicio + 1 + cantidad, inicios[k + 1] ?? lineas.length);
    return leerZona(encabezado, lineas.slice(inicio + 1, hasta));
  });

  const hay = (patron: RegExp) => lineas.some((l) => l.some((t) => patron.test(t.texto)));
  return { titulo, zonas, mejoresTerceros: hay(/mejores\s+terceros/i), mejoresCuartos: hay(/mejores\s+cuartos/i) };
}

// Cada celda con texto, numerada en orden de zona, fila y columna: es lo que se le muestra al modelo.
export type CeldaNumerada = { id: number; zona: number; fila: number; columna: number; texto: string };

export function celdasNumeradas(grilla: Grilla): CeldaNumerada[] {
  const celdas: CeldaNumerada[] = [];
  grilla.zonas.forEach((zona, z) =>
    zona.filas.forEach((fila, i) =>
      fila.celdas.forEach((texto, j) => {
        if (texto !== null) celdas.push({ id: celdas.length + 1, zona: z, fila: i, columna: j, texto });
      }),
    ),
  );
  return celdas;
}
