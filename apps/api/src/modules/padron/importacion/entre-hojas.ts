// El control entre hojas de un lote (decisión 012): un jugador está en una sola categoría, así que
// si aparece en dos hojas va a revisión en las dos. Lógica pura: recibe las propuestas ya auditadas.
import type { FilaExtraida } from '@setpoint/shared';
import { quienEs, type Problema } from './auditar';

// `textos`: el nombre de cada fila como está en la planilla, por número de fila. Sin él, el de la propuesta.
export type HojaParaControlar = { id: number; categoria: string; archivoNombre: string; hoja: string; propuesta: FilaExtraida[]; textos?: Record<number, string> };

// Sin tildes ni mayúsculas: "Martín Sanhueza" y "MARTIN SANHUEZA" son el mismo.
export const normalizar = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

// Quién es cada fila: el jugador del padrón con el que coincide, o su nombre si es nuevo.
const identidad = (fila: FilaExtraida) =>
  fila.coincideCon !== null ? `padron:${fila.coincideCon}` : `nombre:${normalizar(`${fila.nombre} ${fila.apellido}`)}`;

// Cómo se nombra a una fila en un problema: su nombre y su posición entre los jugadores de su hoja.
function quien(hoja: HojaParaControlar, fila: FilaExtraida) {
  const posicion = hoja.propuesta.filter((f) => f.fila < fila.fila).length + 1;
  return { nombre: hoja.textos?.[fila.fila] || `${fila.nombre} ${fila.apellido}`.trim(), posicion };
}

// Dónde está la otra aparición: la hoja si es del mismo archivo, y si no, el archivo.
const dondeEsta = (esta: HojaParaControlar, otra: HojaParaControlar) =>
  esta.archivoNombre === otra.archivoNombre ? `la hoja ${otra.hoja}` : otra.archivoNombre;
const enLista = (partes: string[]) => (partes.length === 1 ? partes[0] : `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`);

// Los problemas nuevos de cada hoja, por id de hoja.
export function controlarEntreHojas(hojas: HojaParaControlar[]): Map<number, Problema[]> {
  const donde = new Map<string, { hoja: HojaParaControlar; fila: FilaExtraida }[]>();
  for (const hoja of hojas) {
    for (const fila of hoja.propuesta) {
      const clave = identidad(fila);
      donde.set(clave, [...(donde.get(clave) ?? []), { hoja, fila }]);
    }
  }

  const problemas = new Map<number, Problema[]>();
  for (const apariciones of donde.values()) {
    if (new Set(apariciones.map((a) => a.hoja.id)).size < 2) continue;
    for (const { hoja, fila } of apariciones) {
      const { nombre, posicion } = quien(hoja, fila);
      const otras = apariciones.filter((a) => a.hoja.id !== hoja.id);
      const mismaCategoria = otras.filter((a) => a.hoja.categoria === hoja.categoria);
      const otraCategoria = otras.filter((a) => a.hoja.categoria !== hoja.categoria);
      const delaHoja = problemas.get(hoja.id) ?? [];
      const sumar = (detalle: string) => delaHoja.push({ fila: fila.fila, detalle });
      if (otraCategoria.length > 0) {
        const en = otraCategoria.map((a) => `${quien(a.hoja, a.fila).posicion}.º en la de ${a.hoja.categoria} (${dondeEsta(hoja, a.hoja)})`);
        sumar(`${nombre || `El ${posicion}.º de la planilla`} es ${posicion}.º en esta planilla de ${hoja.categoria} y ${enLista(en)}. Juega en una sola categoría: elegí en cuál queda, y en la otra no lo importes`);
      }
      if (mismaCategoria.length > 0) {
        const en = [`${posicion}.º en ${mismaCategoria.every((a) => a.hoja.archivoNombre === hoja.archivoNombre) ? 'esta hoja' : 'este archivo'}`, ...mismaCategoria.map((a) => `${quien(a.hoja, a.fila).posicion}.º en ${dondeEsta(hoja, a.hoja)}`)];
        const veces = en.length === 2 ? 'dos veces' : `${en.length} veces`;
        sumar(`${nombre || `El ${posicion}.º de la planilla`} aparece ${veces} en ${hoja.categoria}: ${en.length === 2 ? en.join(' y ') : en.join(', ')}`);
      }
      problemas.set(hoja.id, delaHoja);
    }
  }
  return problemas;
}
