import { celdasNumeradas, type Grilla } from './leer-grilla-zonas';

// zonas-v1: la planilla de zonas de un torneo en curso. Un prompt aparte del ranking: lee otra cosa y
// devuelve otra forma.
// zonas-v2: un 6/0 6/0 sin "Wo" es un partido jugado. Con la v1, Haiku leía algunos como W.O. y
// mandaba a revisión zonas que no tenían nada (eval del 29-11: 3 de 15 de más).
export const VERSION_PROMPT_ZONAS = 'zonas-v2';

export const INSTRUCCIONES_ZONAS = `Leés la planilla de zonas de un torneo de tenis amateur: una grilla por zona, donde cada jugador juega contra todos los demás.

Vas a recibir el nombre del archivo, el título de la planilla, las categorías y los torneos del calendario ("etapas") que ya tiene el circuito (pueden ser ninguno), y las zonas ya separadas: los jugadores de cada zona con sus totales, y cada celda con texto, numerada.

Cada celda es el resultado de un cruce, visto desde el jugador de la fila: "6/1 6/3" es que el jugador de la fila ganó 6-1 y 6-3 contra el de la columna. En los sets, "propios" son los games del jugador de la fila y "rival" los del jugador de la columna.

Reglas:
- Devolvé una entrada en "celdas" por cada celda numerada, con su id, y ninguna más. Copiá los números tal cual están escritos. Nunca calcules, completes ni corrijas un marcador.
- "sets": los sets en el orden en que están escritos. El tercer set de un partido ("10/9") es un super tie-break: superTieBreak true. Los otros, false.
- "tipo":
  - "jugado": se jugó entero, sin ninguna marca.
  - "walkover": la celda dice "Wo" y el marcador es 6/0 6/0 o 0/6 0/6: alguien no se presentó.
  - "abandono": la celda dice "Wo", "(g)" o "(P)" y el marcador es otro: alguien dejó el partido empezado.
  - Una celda sin marca puede ser el lado de quien perdió un partido que la otra celda marca como Wo: es "jugado".
  - El tipo sale solo del texto de esa celda. Sin "Wo", "(g)" ni "(P)" escritos en ella, es "jugado", aunque el marcador sea 6/0 6/0: un 6-0 6-0 también se juega.
- "ganador": 'fila' si ganó el jugador de la fila, 'columna' si ganó el de la columna.
  - En un partido jugado gana quien ganó dos sets.
  - "(g)" marca a quien ganó el partido, y "(P)" a quien lo perdió.
  - En un W.O. gana quien se presentó.
  - Si la celda no dice quién ganó (por ejemplo "6/3 4/6 Wo", un set para cada uno), null. No lo adivines.
- "zonas": una por cada zona del pedido, con su número ("zona"), su letra (la que dice el pedido, o null) y sus jugadores. De cada jugador, en "fila" el número que tiene en el pedido, y "nombre" y "apellido" separados.
  - El nombre puede venir como "Apellido, Nombre", "Apellido Nombre" o "Nombre Apellido", con mayúsculas o minúsculas. Cuando no hay coma, decidí cuál es el apellido por el sentido común: hay apellidos de dos palabras y nombres compuestos. Si el nombre viene en mayúsculas, devolvelo con la primera letra en mayúscula.
  - No cambies ninguna letra del nombre, ni las tildes.
  - Copiá sus cuatro totales ("partidosGanados", "difSets", "difGames", "puesto") tal como están, con su signo. null si no tiene.
- Del título sacá la categoría, el torneo del calendario ("etapa", sin el año), el año y la "edicion" (la etapa con el año: "Verano 2026"). Si es una de las categorías o etapas del circuito, usá ese nombre exacto. null lo que el título no dice: no lo adivines.
- Si lo que recibís no es una planilla de zonas, esPlanillaDeZonas false con el motivo, y nada en zonas ni en celdas.`;

export function armarMensajeZonas({
  archivo,
  grilla,
  etapas,
  categorias,
  hoy,
}: {
  archivo: string;
  grilla: Grilla;
  etapas: string[];
  categorias: string[];
  hoy: Date;
}) {
  const celdas = celdasNumeradas(grilla);
  const zonas = grilla.zonas.map((zona, z) => {
    const jugadores = zona.filas.map((fila, i) => {
      const [pg, ds, dg, puesto] = fila.totales.map((t) => t ?? '(vacío)');
      return `  jugador ${i}: ${zona.encabezado[i] ?? fila.nombre} | partidos ganados ${pg} | dif SET ${ds} | dif game ${dg} | puesto ${puesto}`;
    });
    const suyas = celdas.filter((c) => c.zona === z).map((c) => `  celda ${c.id} (jugador ${c.fila} contra jugador ${c.columna}): ${c.texto}`);
    return `zona ${z}${zona.letra ? ` (letra ${zona.letra})` : ''}\n${jugadores.join('\n')}\n${suyas.join('\n')}`;
  });

  return `<archivo>${archivo}</archivo>

<titulo>${grilla.titulo}</titulo>

<categorias>
${categorias.length > 0 ? categorias.join(', ') : '(ninguna cargada)'}
</categorias>

<etapas>
${etapas.length > 0 ? etapas.join(', ') : '(ninguna cargada)'}
</etapas>

<fecha_de_hoy>${hoy.toISOString().slice(0, 10)}</fecha_de_hoy>

<zonas>
${zonas.join('\n\n')}
</zonas>`;
}
