export type EstadoDeMarca =
  | 'hecho'
  | 'en-curso'
  | 'pendiente'
  | 'vencido'
  | 'esperando'
  | 'nuevo'
  | 'ya-estaba'
  | 'con-resultado'
  | 'sin-resultado'
  | 'libre-en-noche';

// Los cuatro estados de una marca (design.md §6), los mismos en el tablero, las inscripciones y la
// landing: hecho en noche, en curso en azul (un partido con fecha, un lugar que se está pagando),
// pendiente punteado y vencido en rojo.
export const MARCA: Record<EstadoDeMarca, string> = {
  hecho: 'bg-noche',
  'en-curso': 'bg-azul',
  pendiente: 'outline-[1.5px] outline-offset-[-1.5px] outline-dotted outline-pizarra-500',
  vencido: 'bg-rojo',
  // Un partido que espera al anterior: gris claro, sin llamar la atención (decisión 193).
  esperando: 'bg-linea',
  // En el final de una importación, que va sobre la tarjeta noche: lima lo que entró recién al padrón y
  // pizarra lo que ya estaba (decisión 208).
  nuevo: 'bg-lona',
  'ya-estaba': 'bg-pizarra-400',
  // En el final de un torneo importado, también sobre noche, donde lo hecho en noche no se ve: papel el
  // partido que entró con su resultado y punteado claro el que falta (decisión 209).
  'con-resultado': 'bg-papel',
  'sin-resultado': 'outline-[1.5px] outline-offset-[-1.5px] outline-dotted outline-pizarra-400',
  // Un lugar libre del cupo en la tarjeta noche del torneo recién publicado (decisión 210).
  'libre-en-noche': 'outline-[1.5px] outline-offset-[-1.5px] outline-dotted outline-pizarra-400',
};
