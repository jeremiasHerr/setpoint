import { erroresContraElNombre } from '@setpoint/shared';

// La búsqueda en el padrón de quien se inscribe por primera vez (decisiones 051 y 168). Es un buscador,
// no una lista: no muestra nada hasta 3 letras y como mucho 5 resultados.

export const MAXIMO_DE_RESULTADOS = 5;
const LETRAS_MINIMAS = 3;

// "Pérez" y "perez" son lo mismo.
export function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

function palabras(texto: string) {
  return normalizar(texto).split(/\s+/).filter(Boolean);
}

type ConNombre = { nombre: string; apellido: string };

// Cuántas palabras de lo que escribió se parecen a alguna del nombre, y con cuántos errores en
// total. Las de menos de 3 letras no cuentan. Así "Lucas Matías Bravo" encuentra a "Lucas Bravo", y
// con errores de tipeo "Lcuas Bravo" también (decisión 168). Sin errores, cada palabra tiene que
// estar dentro de alguna del nombre.
export function coincidencias(perfil: ConNombre, consulta: string, conErrores = true) {
  const delPerfil = palabras(`${perfil.nombre} ${perfil.apellido}`);
  const parecidas = palabras(consulta)
    .filter((p) => p.length >= LETRAS_MINIMAS)
    .map((p) => (conErrores ? erroresContraElNombre(p, delPerfil) : delPerfil.some((d) => d.includes(p)) ? 0 : null))
    .filter((e): e is number => e !== null);
  return { palabras: parecidas.length, errores: parecidas.reduce((a, b) => a + b, 0) };
}

// Los que coinciden en al menos una palabra: primero los que coinciden en más, después los de
// menos errores. El "¿Sos…?" busca sin errores: lo propone el sistema, nadie lo tipeó.
export function buscar<T extends ConNombre>(perfiles: T[], consulta: string, { conErrores = true } = {}): T[] {
  return perfiles
    .map((perfil) => ({ perfil, ...coincidencias(perfil, consulta, conErrores) }))
    .filter((c) => c.palabras > 0)
    .sort((a, b) => b.palabras - a.palabras || a.errores - b.errores || a.perfil.apellido.localeCompare(b.perfil.apellido, 'es'))
    .slice(0, MAXIMO_DE_RESULTADOS)
    .map((c) => c.perfil);
}

// Otro perfil de la categoría con el mismo apellido y el mismo nombre, o la misma inicial: la
// vinculación queda para que la revise la organización (decisión 051).
export function homonimosDe<T extends ConNombre & { id: number }>(elegido: ConNombre & { id: number }, otros: T[]): T[] {
  const apellido = normalizar(elegido.apellido);
  const inicial = normalizar(elegido.nombre)[0];
  return otros.filter((o) => o.id !== elegido.id && normalizar(o.apellido) === apellido && normalizar(o.nombre)[0] === inicial);
}

export function esPosibleHomonimo(elegido: ConNombre & { id: number }, otros: (ConNombre & { id: number })[]) {
  return homonimosDe(elegido, otros).length > 0;
}
