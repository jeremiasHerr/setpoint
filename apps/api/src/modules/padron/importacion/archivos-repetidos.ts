// Dos archivos idénticos, byte por byte, en un mismo lote (decisión 167): la API no los lee dos veces.
import { createHash } from 'node:crypto';

// El nombre del segundo archivo con el mismo contenido que uno anterior, o null si no hay.
export function archivoRepetido(archivos: { nombre: string; contenido: Buffer }[]): string | null {
  const vistos = new Set<string>();
  for (const { nombre, contenido } of archivos) {
    const hash = createHash('sha256').update(contenido).digest('hex');
    if (vistos.has(hash)) return nombre;
    vistos.add(hash);
  }
  return null;
}
