// Importación automática por excepción (decisión 118): qué filas se importan solas y por qué va a
// revisión cada una de las demás. Lógica pura: no llama a la IA ni toca la base.
import { seParecenLosNombres, type DecisionImportacion, type FilaExtraida } from '@setpoint/shared';
import type { Auditoria } from './auditar';
import { normalizar } from './entre-hojas';

type PersonaDelPadron = { nombre: string; apellido: string };

// El motivo por el que una fila va a revisión, o null si se importa sola. Se importa sola si:
//   1. la auditoría no le encontró problemas, ni a ella ni a la hoja (incluye el control entre hojas)
//   2. su identidad es segura: coincide con el padrón con confianza alta, o es claramente nueva. Que
//      sea nueva lo dice el modelo, pero lo verifica el código: si ya hay un jugador activo con ese
//      apellido, o con un nombre que se parece (un error de tipeo, decisión 186), un existente que la IA
//      tomó por nuevo quedaría duplicado, con el ranking partido.
// La fuente es siempre auditable: Excel, CSV, PDF con texto o texto pegado, todos con texto contra el
// cual verificar cada número (decisión 141). Las imágenes todavía no se importan.
export function motivoDeRevision(fila: FilaExtraida, auditoria: Auditoria, padron: PersonaDelPadron[]): string | null {
  if (auditoria.globales.length > 0) return 'La planilla entera tuvo un problema al leerla';
  const problema = auditoria.porFila.find((p) => p.fila === fila.fila);
  if (problema) return problema.detalle;
  if (fila.coincideCon !== null) {
    return fila.confianza === 'alta' ? null : 'No es seguro que sea el jugador del padrón';
  }
  const nombre = `${fila.nombre} ${fila.apellido}`;
  const parecidos = padron.filter((p) => seParecenLosNombres(p, nombre));
  if (parecidos.length > 0) return `Se parece a ${parecidos.map((p) => `${p.nombre} ${p.apellido}`).join(', ')}, del padrón`;
  const apellido = normalizar(fila.apellido);
  if (padron.some((p) => normalizar(p.apellido) === apellido)) return `Ya hay un ${fila.apellido} en el padrón`;
  return null;
}

// Por número de fila, las que van a revisión con su motivo. Las que no están se importan solas.
export function filasARevisar(propuesta: FilaExtraida[], auditoria: Auditoria, padron: PersonaDelPadron[]) {
  const revisar: Record<number, string> = {};
  for (const fila of propuesta) {
    const motivo = motivoDeRevision(fila, auditoria, padron);
    if (motivo !== null) revisar[fila.fila] = motivo;
  }
  return revisar;
}

// Lo que la organización habría decidido para una fila segura: vincular a quien coincide, o crearlo.
export function decisionSegura(hoja: number, fila: FilaExtraida): DecisionImportacion {
  return fila.coincideCon !== null
    ? { hoja, fila: fila.fila, accion: 'vincular', jugadorId: fila.coincideCon }
    : { hoja, fila: fila.fila, accion: 'crear' };
}

// Un jugador juega en una sola categoría (decisión 213): vincular una fila con alguien del padrón que está
// en otra lo pasa a la de la planilla y le borra los puntos de la otra. Eso nunca se hace solo: la fila va
// a revisión aunque la coincidencia sea segura. Quien no tiene categoría no va: vincularlo solo le asigna una.
export function enOtraCategoria(
  propuesta: FilaExtraida[],
  categoria: string,
  padron: { id: number; categoria: string | null }[],
): Record<number, string> {
  const revisar: Record<number, string> = {};
  for (const fila of propuesta) {
    const suyo = fila.coincideCon !== null ? padron.find((p) => p.id === fila.coincideCon) : undefined;
    if (!suyo?.categoria || normalizar(suyo.categoria) === normalizar(categoria)) continue;
    revisar[fila.fila] = `Está en ${suyo.categoria} en el padrón, y esta planilla es de ${categoria}`;
  }
  return revisar;
}
