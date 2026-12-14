// Cómo se escribe el nombre de un jugador (decisión 218). La regla es una sola para la web y la app;
// cada una mide si el nombre entra donde va.

type Persona = { nombre: string; apellido: string };

// "Maria de los Angeles": lo que no es un nombre no lleva inicial.
const PARTICULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y']);

const inicial = (palabra: string) => `${palabra.charAt(0).toUpperCase()}.`;

const juntar = (nombre: string, apellido: string) => `${nombre.trim()} ${apellido.trim()}`.trim();

// Lo que va antes del apellido, de lo más largo a lo más corto:
// "Tomas Agustin", "Tomas A.", "T." y nada. Se usa la primera que entra: si ni la inicial entra, es
// mejor el apellido solo y entero que "T. Meng…". Siempre son cuatro, aunque se repitan: así los dos de
// un partido se abrevian parejo, y nunca queda "Parada · J. Riquelme".
export function formasDelNombre(nombre: string): string[] {
  const [primero, ...resto] = nombre.trim().split(/\s+/).filter(Boolean);
  if (!primero) return ['', '', '', ''];
  const iniciales = resto.filter((p) => !PARTICULAS.has(p.toLowerCase())).map(inicial);
  return [[primero, ...resto].join(' '), [primero, ...iniciales].join(' '), inicial(primero), ''];
}

export const nombreCompleto = ({ nombre, apellido }: Persona) => juntar(nombre, apellido);

// Para una frase ("Ganó Tomas Mengon"), donde no se mide: el primer nombre y el apellido.
export const nombreEnFrase = ({ nombre, apellido }: Persona) => juntar(nombre.trim().split(/\s+/)[0], apellido);

// Los dos de un partido en una frase. Si quedaran iguales ("Juan Carlos" y "Juan Martin Pérez"), van enteros.
export function nombresEnFrase(a: Persona, b: Persona): [string, string] {
  const [deA, deB] = [nombreEnFrase(a), nombreEnFrase(b)];
  return deA === deB ? [nombreCompleto(a), nombreCompleto(b)] : [deA, deB];
}
