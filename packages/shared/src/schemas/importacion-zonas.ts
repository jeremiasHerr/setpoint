import { z } from 'zod';
import type { EstadoImportacion } from './importacion';
import type { FilaDePosiciones } from './posiciones';

// La planilla de zonas de un torneo en curso, como la exporta POLENTA a PDF: una grilla por zona, con
// los resultados de cada cruce y, al lado, los totales. Se lee con IA, se audita contra la grilla, se
// muestra y, al confirmar la importación, crea el torneo con sus partidos.

// --- Lo que devuelve el modelo (se valida con Zod en el borde) ---
// Los números son z.number() sin .int(): el JSON Schema de un entero lleva límites que la salida
// estructurada no soporta. Que sean enteros lo controla la auditoría.

// Cada celda de la grilla con texto va numerada en el pedido: el modelo la interpreta por su número,
// sin repetir dónde está. Los sets van desde el jugador de la fila: `propios` son sus games.
export const setLeidoSchema = z.object({
  propios: z.number(),
  rival: z.number(),
  superTieBreak: z.boolean(),
});

// `sin_jugar` no sale de una celda con texto: existe porque la vista lo usa para las celdas vacías.
export const tipoDeCeldaSchema = z.enum(['jugado', 'walkover', 'abandono', 'sin_jugar']);

export const celdaLeidaSchema = z.object({
  id: z.number(),
  tipo: tipoDeCeldaSchema,
  sets: z.array(setLeidoSchema),
  // Quién ganó, desde la celda: 'fila' es el jugador de la fila. null si la celda no lo dice.
  ganador: z.enum(['fila', 'columna']).nullable(),
});

export const jugadorLeidoSchema = z.object({
  // Posición en el encabezado de la zona, desde 0.
  fila: z.number(),
  nombre: z.string(),
  apellido: z.string(),
  // Los totales tal como están en la planilla. null si no hay.
  partidosGanados: z.number().nullable(),
  difSets: z.number().nullable(),
  difGames: z.number().nullable(),
  puesto: z.number().nullable(),
});

export const zonaLeidaSchema = z.object({
  // Número de zona, como en el pedido (desde 0).
  zona: z.number(),
  letra: z.string().nullable(),
  jugadores: z.array(jugadorLeidoSchema),
});

export const respuestaZonasSchema = z.object({
  esPlanillaDeZonas: z.boolean(),
  motivo: z.string().nullable(),
  // Del título: edición ("Verano 2026"), categoría y torneo del calendario. null lo que no dice.
  edicion: z.string().nullable(),
  categoria: z.string().nullable(),
  etapa: z.string().nullable(),
  anio: z.number().nullable(),
  zonas: z.array(zonaLeidaSchema),
  celdas: z.array(celdaLeidaSchema),
});

export type SetLeido = z.infer<typeof setLeidoSchema>;
export type TipoDeCelda = z.infer<typeof tipoDeCeldaSchema>;
export type CeldaLeida = z.infer<typeof celdaLeidaSchema>;
export type JugadorLeido = z.infer<typeof jugadorLeidoSchema>;
export type RespuestaZonas = z.infer<typeof respuestaZonasSchema>;

// Cómo se llama la edición: la que detectó la IA o, si la planilla no la dice, el torneo del calendario
// y el año, o el título.
export function edicionDelTorneo(
  torneo: { edicion: string | null; etapa: string | null; anio: number | null; titulo: string },
  archivoNombre: string,
) {
  if (torneo.edicion) return torneo.edicion;
  if (torneo.etapa && torneo.anio) return `${torneo.etapa} ${torneo.anio}`;
  return torneo.titulo || archivoNombre.replace(/\.[^.]+$/, '');
}

// --- Lo que elige la organización al confirmar, por torneo detectado ---

const entero = (min: number, max: number) =>
  z.number({ error: 'Tiene que ser un número' }).int('Tiene que ser un número entero').min(min, `Como mínimo ${min}`).max(max, `Como máximo ${max}`);

// Cada jugador a revisar, por su clave: el id del jugador del padrón al que corresponde, o 'nuevo'.
export const eleccionDeJugadorSchema = z.union([z.literal('nuevo'), z.number().int().positive()]);

// Los valores por defecto los calcula la API y viajan en `TorneoDetectado.porDefecto`: lo que no se manda
// vale eso. `zonasHasta` es obligatoria solo si quedan partidos sin resultado.
export const configDelTorneoSchema = z.object({
  crear: z.boolean().default(true),
  clasificanPorGrupo: entero(1, 3).optional(),
  tieneComplementaria: z.boolean().optional(),
  completarCampeonato: z.boolean().optional(),
  zonasHasta: z.iso.date('Fecha inválida').nullable().optional(),
  // Solo si la planilla no los dice (decisión 170): la categoría del circuito, y el torneo del calendario
  // o null si no es de ninguno. Lo que la planilla sí dice no se cambia.
  categoria: z.string().trim().min(1).max(80).nullable().optional(),
  etapa: z.string().trim().min(1).max(80).nullable().optional(),
  plazoPorRondaDias: entero(1, 30).optional(),
  plazoGruposDias: entero(1, 90).optional(),
  jugadores: z.record(z.string(), eleccionDeJugadorSchema).default({}),
});

// Por id de hoja, como todo lo del lote (decisión 012).
export const configDeTorneosSchema = z.record(z.string(), configDelTorneoSchema);

export type ConfigDelTorneo = z.output<typeof configDelTorneoSchema>;
export type ConfigDeTorneos = z.output<typeof configDeTorneosSchema>;

// Lo que se puede editar de un torneo antes de crearlo, ya resuelto.
export type ValoresDelTorneo = {
  crear: boolean;
  clasificanPorGrupo: number;
  tieneComplementaria: boolean;
  completarCampeonato: boolean;
  zonasHasta: string | null;
  // La categoría y el torneo del calendario que se eligieron a mano porque la planilla no los dice (decisión
  // 170). null vale lo que dice la planilla.
  categoria: string | null;
  etapa: string | null;
  plazoPorRondaDias: number;
  plazoGruposDias: number;
};

// --- Lo que devuelve la API: los torneos detectados en la importación ---

export type PartidoSinResultado = {
  // La letra de la zona, o su número si la planilla no la dice.
  zona: string;
  // Los dos, como están en la planilla.
  jugadores: [string, string];
  motivo: string;
};

export type CandidatoDeJugador = {
  id: number;
  nombre: string;
  apellido: string;
  categoria: string | null;
  // El nombre del último torneo en el que tuvo una inscripción paga, para distinguir a dos parecidos.
  ultimoTorneo: string | null;
  // Sus puntos en el ranking vigente de su categoría. null si la organización no usa ranking.
  puntos: number | null;
};

// Un jugador de las zonas que no se pudo emparejar solo con el padrón: hay que elegir a quién
// corresponde, o que es nuevo. `clave` es la que va en `ConfigDelTorneo.jugadores`.
export type JugadorARevisar = {
  clave: string;
  enLaPlanilla: string;
  zona: string;
  motivo: string;
  candidatos: CandidatoDeJugador[];
};

export type TotalDeFila = 'partidosGanados' | 'difSets' | 'difGames' | 'puesto';

// Los cuatro totales de una fila, de la planilla o del sistema. null si no están o no se leyeron.
export type TotalesDeFila = Record<TotalDeFila, number | null>;

// Un problema de una zona, ubicado en la grilla: `fila` y `columna` desde 0, en el orden del
// encabezado. Una celda tiene fila y columna; un total, fila y `total`; un problema de toda la zona
// no tiene ninguno. Con el valor de la planilla y el del sistema cuando se pueden comparar.
export type ProblemaDeZona = {
  fila: number | null;
  columna: number | null;
  total: TotalDeFila | null;
  detalle: string;
  planilla: string | null;
  // Lo que calcula el sistema, que es lo que se guarda; null si no aplica.
  sistema: string | null;
};

export type CeldaDeZona = {
  // Como está escrita en la planilla ("7/5 2/6 10/9"). Vacía si no se jugó.
  texto: string;
  tipo: TipoDeCelda;
  sets: SetLeido[];
  // Solo en un abandono que se guarda con los sets completados a favor de quien siguió (decisión 166),
  // desde el jugador de la fila. null si se guarda como cualquier otro partido.
  setsAGuardar: SetLeido[] | null;
  ganador: 'fila' | 'columna' | null;
  // Por qué esta celda tiene un problema, si lo tiene.
  problema: string | null;
};

export type JugadorDeZona = {
  // El nombre del encabezado, tal como está escrito en la planilla.
  enLaPlanilla: string;
  nombre: string;
  apellido: string;
  planilla: TotalesDeFila;
  // Lo que calcula el sistema con los resultados, con la cascada de desempates de las zonas.
  sistema: TotalesDeFila;
  // La fila del sistema completa, con lo que la planilla no trae: los sets y games ganados y qué la
  // separó del de abajo. El final de la importación la muestra al lado del PDF y explica cada puesto
  // distinto (decisión 209). Las importaciones de antes no la tienen.
  tabla?: FilaDeLaZona;
};

// Lo de una fila de la tabla de posiciones que explica su puesto. En la auditoría, el último desempate
// (el ranking) es el orden de los renglones de la planilla: todavía no hay siembra.
export type FilaDeLaZona = Pick<
  FilaDePosiciones,
  'partidosJugados' | 'setsGanados' | 'setsPerdidos' | 'gamesGanados' | 'gamesPerdidos' | 'desempateConElSiguiente'
>;

export type ZonaDetectada = {
  letra: string | null;
  // 'segura' si ningún control le encontró un problema; si no, 'para_revisar'.
  estado: 'segura' | 'para_revisar';
  jugadores: JugadorDeZona[];
  // La matriz de la grilla: celdas[fila][columna], null en la diagonal.
  celdas: (CeldaDeZona | null)[][];
  partidos: number;
  jugados: number;
  problemas: ProblemaDeZona[];
};

export type TorneoDetectado = {
  // La hoja de la importación de la que sale.
  hojaId: number;
  archivoNombre: string;
  estado: EstadoImportacion;
  // Por qué no se pudo leer, si terminó en ERROR. Sin zonas.
  error: string | null;
  // El título tal como está en la planilla.
  titulo: string;
  // Lo que se detectó del título. Cada uno dice si ya existe en el circuito.
  edicion: string | null;
  categoria: string | null;
  categoriaExiste: boolean;
  etapa: string | null;
  etapaExiste: boolean;
  anio: number | null;
  cantidadDeZonas: number;
  jugadores: number;
  partidos: number;
  jugados: number;
  mejoresTerceros: boolean;
  mejoresCuartos: boolean;
  zonasSeguras: number;
  zonasARevisar: number;
  // Problemas de toda la planilla, no de una zona.
  problemas: string[];
  zonas: ZonaDetectada[];
  // Lo que sigue sale de la base y de lo que se va a crear: no se guarda en la hoja.
  // Si ya hay un torneo con esa edición y esa categoría. Confirmar no lo crea.
  yaExiste: boolean;
  // Los torneos que ya existen con esa edición, en cualquier categoría: la web sabe si el que se crea
  // chocaría también cuando la categoría se elige a mano (decisión 170).
  yaExisten: { categoria: string; id: number }[];
  // Por qué no se puede crear, si no se puede (incluye `yaExiste`). null si se puede.
  impedimento: string | null;
  porDefecto: ValoresDelTorneo;
  // Los partidos que se crean sin resultado: los que no se jugaron y los que no se pudieron cargar.
  partidosSinResultado: {
    sinJugar: number;
    // Los mismos que cuenta `sinJugar`, uno por uno y con su zona, para mostrarlos en la zona (decisión 170).
    noSeJugaron: PartidoSinResultado[];
    noSePudieron: PartidoSinResultado[];
  };
  // Cómo se emparejan los jugadores de las zonas con el padrón.
  jugadoresDelTorneo: { vinculados: number; nuevos: number; aRevisar: JugadorARevisar[] };
};
