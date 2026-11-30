// Detecta la misma planilla en dos hojas de un lote (decisión 167), antes de llamar al modelo: el PDF
// y el Excel del mismo ranking dan las mismas filas, y leerlos con IA llenaba la revisión de conflictos.
// Lógica pura: compara las filas ya leídas, no toca la base ni la IA.
import { numerosDeFila } from './auditar';
import type { Celda, FilaPlanilla } from './leer-planilla';

// Proporción de renglones de la hoja más chica que tienen que estar en la otra.
export const PROPORCION_IGUAL = 0.8;
// Con menos renglones no hay con qué comparar: dos tablitas chicas se parecen por casualidad.
export const MINIMO_DE_RENGLONES = 5;

const palabrasDe = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .match(/\p{L}+/gu) ?? [];

// Un renglón se reduce a sus palabras, sin tildes, mayúsculas, comas ni puntos y ordenadas ("SANHUEZA,
// Martín" y "Martín Sanhueza" dan lo mismo), y a la secuencia de sus números. Los números cuentan: el
// ranking de 2025 y el de 2026 tienen casi los mismos nombres y no son la misma planilla. Sin letras o sin
// números (títulos, encabezados) no es un renglón comparable: null.
export function claveDeRenglon(celdas: Celda[]): string | null {
  const numeros = numerosDeFila(celdas);
  const palabras = celdas
    .filter((c): c is string => typeof c === 'string' && numerosDeFila([c]).length === 0)
    .flatMap(palabrasDe)
    .sort();
  if (palabras.length === 0 || numeros.length === 0) return null;
  return `${palabras.join(' ')}|${numeros.join(',')}`;
}

export const clavesDeHoja = (filas: FilaPlanilla[]) =>
  new Set(filas.flatMap((f) => claveDeRenglon(f.celdas) ?? []));

// Si dos hojas son la misma planilla: al menos el 80% de los renglones de la más chica están en la otra.
export function sonLaMismaPlanilla(a: FilaPlanilla[], b: FilaPlanilla[]): boolean {
  const clavesA = clavesDeHoja(a);
  const clavesB = clavesDeHoja(b);
  const [chica, grande] = clavesA.size <= clavesB.size ? [clavesA, clavesB] : [clavesB, clavesA];
  if (chica.size < MINIMO_DE_RENGLONES) return false;
  let comunes = 0;
  for (const clave of chica) if (grande.has(clave)) comunes++;
  return comunes / chica.size >= PROPORCION_IGUAL;
}

// Para cada hoja, el índice de la hoja anterior del lote con la que es la misma planilla, o null si hay
// que leerla. Se compara solo con las que sí se leen: la segunda, en el orden del lote, es la que se salta.
// Las hojas sin filas (una grilla de zonas, un archivo que no se abrió) no se comparan.
export function hojasRepetidas(hojas: (FilaPlanilla[] | null)[]): (number | null)[] {
  const resultado: (number | null)[] = [];
  hojas.forEach((filas, i) => {
    const igual = filas && filas.length > 0 ? hojas.findIndex((otra, j) => j < i && resultado[j] === null && otra !== null && sonLaMismaPlanilla(filas, otra)) : -1;
    resultado.push(igual === -1 ? null : igual);
  });
  return resultado;
}
