// El control entre hojas de un lote (decisión 012): un jugador está en una sola categoría, así que
// si aparece en dos hojas va a revisión en las dos. Lógica pura: recibe las propuestas ya auditadas.
import type { FilaExtraida } from '@setpoint/shared';
import { quienEs, type Problema } from './auditar';

// `textos`: el nombre de cada fila como está en la planilla, por número de fila. Sin él, el de la propuesta.
export type HojaParaControlar = { id: number; categoria: string; propuesta: FilaExtraida[]; textos?: Record<number, string> };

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
      const otras = apariciones
        .filter((a) => a.hoja.id !== hoja.id)
        .map((a) => `${a.hoja.categoria} (${quien(a.hoja, a.fila).posicion}.º)`)
        .join(', ');
      const delaHoja = problemas.get(hoja.id) ?? [];
      const { nombre, posicion } = quien(hoja, fila);
      delaHoja.push({ fila: fila.fila, detalle: `${quienEs(nombre, posicion)}: también está en ${otras}. Un jugador va en una sola categoría` });
      problemas.set(hoja.id, delaHoja);
    }
  }
  return problemas;
}
