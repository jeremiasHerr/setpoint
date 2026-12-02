// Los buscadores de personas de la web y de la app (decisiones 146 y 168): se escribe el nombre, el
// apellido o los dos, en cualquier orden, sin que importen las tildes ni las mayúsculas. Buscan
// recién desde la tercera letra y toleran errores de tipeo.

// "Quilodrán" y "quilodran" son lo mismo. Con el rango de las marcas combinables y no con
// \p{Diacritic}, para que en la app corra igual.
export function sinTildes(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}

// Con menos letras escritas, el buscador todavía no filtra: muestra todo.
export const LETRAS_PARA_BUSCAR = 3;

// Si lo escrito ya alcanza para filtrar, sin contar los espacios.
export function estaBuscando(busqueda: string) {
  return sinTildes(busqueda).replace(/\s/g, '').length >= LETRAS_PARA_BUSCAR;
}

// Si cada palabra escrita está dentro de alguna del nombre completo: "juan pe" y "perez juan"
// encuentran a Juan Pérez, y "juan" a todos los Juan. Sin nada escrito, coinciden todos. Es exacta:
// la usa la importación, donde un parecido no puede vincular a nadie (decisión 118).
export function coincideConElNombre(persona: { nombre: string; apellido: string }, busqueda: string) {
  const escritas = sinTildes(busqueda).split(/\s+/).filter(Boolean);
  const delNombre = sinTildes(`${persona.nombre} ${persona.apellido}`).split(/\s+/);
  return escritas.every((escrita) => delNombre.some((palabra) => palabra.includes(escrita)));
}

// Cuántos errores se le perdonan a una palabra escrita: ninguno con menos de 3 letras, 1 hasta 5 y
// 2 desde 6 (decisión 168).
function erroresPermitidos(letras: number) {
  if (letras < LETRAS_PARA_BUSCAR) return 0;
  return letras < 6 ? 1 : 2;
}

// Cuántos cambios hacen falta para pasar de un texto al otro: una letra cambiada, de más, de menos
// o dos vecinas invertidas cuentan uno cada uno ("tpmas" → "tomas", "tomsa" → "tomas").
function distancia(a: string, b: string) {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const costo = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + costo);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

// Los errores de una palabra escrita contra una del nombre, o null si no se parecen. Sin errores si
// está dentro de la palabra; si no, se compara con su comienzo, para que "tpm" encuentre a Tomás
// mientras se escribe.
function erroresContra(escrita: string, palabra: string): number | null {
  if (palabra.includes(escrita)) return 0;
  const permitidos = erroresPermitidos(escrita.length);
  let menor: number | null = null;
  const desde = Math.max(1, escrita.length - permitidos);
  const hasta = Math.min(palabra.length, escrita.length + permitidos);
  for (let largo = desde; largo <= hasta; largo++) {
    const errores = distancia(escrita, palabra.slice(0, largo));
    if (errores <= permitidos && (menor === null || errores < menor)) menor = errores;
  }
  return menor;
}

// Los errores de una palabra escrita contra la que mejor se le parece del nombre, o null si ninguna.
export function erroresContraElNombre(escrita: string, delNombre: string[]): number | null {
  const errores = delNombre.map((palabra) => erroresContra(escrita, palabra)).filter((e): e is number => e !== null);
  return errores.length === 0 ? null : Math.min(...errores);
}

// Para los buscadores: cuántos errores tiene la búsqueda contra el nombre completo, o null si no lo
// encuentra. Cada palabra escrita tiene que parecerse a alguna del nombre. Con menos de 3 letras
// escritas en total no filtra: da 0 para todos.
export function erroresDeLaBusqueda(persona: { nombre: string; apellido: string }, busqueda: string): number | null {
  if (!estaBuscando(busqueda)) return 0;
  const escritas = sinTildes(busqueda).split(/\s+/).filter(Boolean);
  const delNombre = sinTildes(`${persona.nombre} ${persona.apellido}`).split(/\s+/);
  let total = 0;
  for (const escrita of escritas) {
    const errores = erroresContraElNombre(escrita, delNombre);
    if (errores === null) return null;
    total += errores;
  }
  return total;
}

export function coincideConLaBusqueda(persona: { nombre: string; apellido: string }, busqueda: string) {
  return erroresDeLaBusqueda(persona, busqueda) !== null;
}

// Los que coinciden, primero los escritos sin errores y, entre iguales, en el orden en que venían.
export function buscarPorNombre<T extends { nombre: string; apellido: string }>(lista: T[], busqueda: string) {
  return lista
    .map((item, orden) => ({ item, orden, errores: erroresDeLaBusqueda(item, busqueda) }))
    .filter((c): c is { item: T; orden: number; errores: number } => c.errores !== null)
    .sort((a, b) => a.errores - b.errores || a.orden - b.orden)
    .map((c) => c.item);
}

// Las palabras de un nombre para compararlo con otro: sin tildes, mayúsculas, comas ni puntos.
const palabrasDelNombre = (texto: string) => sinTildes(texto.replace(/[,.]/g, ' ')).split(/\s+/).filter(Boolean);

// Si el nombre de una planilla se parece al de alguien del padrón (decisión 186): cada palabra
// significativa del nombre se parece a alguna palabra entera del de la persona, con la tolerancia de la
// decisión 168 medida contra la más corta de las dos. No es la búsqueda: no compara con el comienzo de
// la palabra, porque acá no se escribe de a poco. Va en cualquier orden ("Luconi Marcelo"). Las palabras de
// menos de 3 letras (de, la, iniciales) no cuentan, salvo que no haya otras: entonces tienen que ser iguales.
// Dos que solo comparten el nombre de pila no se parecen: el apellido tiene que parecerse también.
export function seParecenLosNombres(persona: { nombre: string; apellido: string }, nombre: string) {
  const palabras = palabrasDelNombre(nombre);
  const delNombre = palabrasDelNombre(`${persona.nombre} ${persona.apellido}`);
  const significativas = palabras.filter((p) => p.length >= LETRAS_PARA_BUSCAR);
  const parecida = (a: string, b: string) => distancia(a, b) <= erroresPermitidos(Math.min(a.length, b.length));
  if (significativas.length === 0) return palabras.length > 0 && palabras.every((p) => delNombre.includes(p));
  return significativas.every((p) => delNombre.some((d) => parecida(p, d)));
}
