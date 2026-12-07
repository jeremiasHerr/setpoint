import { z } from 'zod';
import { configDeTorneosSchema, type TorneoDetectado } from './importacion-zonas';

// Qué hace la organización con cada fila que interpretó la IA.
export const accionImportacion = z.enum(['vincular', 'crear', 'excluir']);
export type AccionImportacion = z.infer<typeof accionImportacion>;

export const decisionImportacionSchema = z
  .object({
    // La hoja de la importación: cada archivo y cada hoja tiene su lista de filas (decisión 012).
    hoja: z.number().int(),
    fila: z.number().int(),
    accion: accionImportacion,
    jugadorId: z.number().int().positive().optional(),
  })
  .refine((d) => d.accion !== 'vincular' || d.jugadorId !== undefined, {
    message: 'Elegí con qué jugador del padrón vincularlo',
    path: ['jugadorId'],
  });

// Lo que se elige al revisar: la categoría de las hojas que no la decían y no se eligió al subir
// (decisión 011), por id de hoja.
const categoriasElegidas = z.record(z.string(), z.string().trim().min(1).max(40)).optional();

// Confirma lo que se crea en el circuito y aplica las filas seguras (decisión 118).
// Con `torneos`, si no queda ninguna fila por revisar, también se crean los torneos de las planillas de zonas.
export const aplicarImportacionSchema = z.object({ categorias: categoriasElegidas, torneos: configDeTorneosSchema.optional() });

// Las decisiones van solo para las filas a revisar: las seguras se aplican sin preguntar (decisión 118).
export const confirmarImportacionSchema = z.object(
  {
    decisiones: z.array(decisionImportacionSchema),
    categorias: categoriasElegidas,
    // Lo que se elige de cada torneo de las planillas de zonas, por id de hoja. Lo que falta vale el por defecto.
    torneos: configDeTorneosSchema.optional(),
  },
  { error: 'Faltan las decisiones' },
);

export type DecisionImportacion = z.infer<typeof decisionImportacionSchema>;
export type DatosConfirmarImportacion = z.infer<typeof confirmarImportacionSchema>;
export type DatosAplicarImportacion = z.infer<typeof aplicarImportacionSchema>;

// --- Lo que devuelve la API ---

export type EstadoImportacion = 'PENDIENTE' | 'PROCESADO' | 'CONFIRMADO' | 'DESCARTADO' | 'ERROR';

export type CasilleroPropuesto = { etapa: string; anio: number; puntos: number };

// Un jugador tal como lo interpretó la IA, con su número de fila en la planilla.
export type FilaExtraida = {
  fila: number;
  nombre: string;
  apellido: string;
  casilleros: CasilleroPropuesto[];
  acumulado: number | null;
  coincideCon: number | null;
  confianza: 'alta' | 'media' | 'baja' | null;
};

// Lo que ve quien revisa: además, los textos de la fila tal como están en la planilla
// ("J. Painemil"). La IA devuelve el nombre del padrón cuando lo reconoce.
// `posicion`: el lugar del jugador entre los de su hoja, de arriba hacia abajo, desde 1: es lo que la
// organización puede contar en su planilla.
// Con la importación por excepción (decisión 118), además: por qué va a revisión (null si se importa
// sola) y si ya se aplicó.
// `jugador`: el que quedó en la fila al aplicarla, y si lo dio de alta esta importación (decisión 208).
// null si no se aplicó, si quedó afuera o si el jugador ya no existe.
export type FilaPropuesta = FilaExtraida & {
  enLaPlanilla: string;
  revisar: string | null;
  aplicada: boolean;
  posicion: number;
  jugador: { id: number; nuevo: boolean } | null;
};

export type ProblemaImportacion = { fila: number | null; detalle: string };

export type ConteosImportacion = { existentes: number; nuevos: number; dudosos: number; conProblemas: number };

// Una hoja de un archivo del lote (decisión 012). Una que no se pudo leer queda en ERROR, con el
// motivo, y no frena a las demás: al confirmar, queda afuera.
export type HojaImportada = {
  id: number;
  archivoNombre: string;
  hoja: string;
  estado: EstadoImportacion;
  error: string | null;
  // Un Excel o un CSV tienen la fila a la vista, y `fila` es la real. En un PDF o un texto pegado no:
  // ahí solo sirve la posición.
  conFilaVisible: boolean;
  // Si es la misma planilla que otra del lote, la otra: no se leyó con IA y su estado es PENDIENTE hasta
  // que la organización pida leerla igual (decisión 167).
  igualA: { archivoNombre: string; hoja: string } | null;
  // La elegida al subir o la que dice la planilla. null si no la dice: se elige al revisar.
  categoria: string | null;
  // Vacías si terminó en ERROR antes de tener una propuesta.
  propuesta: FilaPropuesta[];
  problemas: ProblemaImportacion[];
  conteos: ConteosImportacion;
};

export type TorneoCreado = {
  id: number;
  // La hoja de zonas de la que salió, para poner sus zonas al lado del PDF (decisión 209). null en una
  // importación de antes que no lo guardó.
  hojaId: number | null;
  nombre: string;
  categoria: string;
  // Del formato, para decir quiénes pasan al Campeonato.
  clasificanPorGrupo: number;
  completarCampeonato: boolean;
  inscriptos: number;
  conResultado: number;
  // Los partidos que quedan por jugar, y hasta cuándo: la fecha límite más lejana, o null si no queda ninguno.
  paraJugar: number;
  fechaLimite: string | null;
  // Los jugadores que dio de alta esta importación y están inscriptos en el torneo.
  jugadoresNuevos: number;
};

export type Importacion = {
  id: number;
  // El del archivo, o "3 archivos".
  archivoNombre: string;
  estado: EstadoImportacion;
  creadoEn: string;
  // Cuándo se aplicaron las filas seguras (decisión 118). Con estado PROCESADO, quedan filas por revisar.
  aplicadaEn: string | null;
  // Cuándo se deshizo. Queda DESCARTADO.
  deshechaEn: string | null;
  confirmadaEn: string | null;
  // Motivo, si terminó en ERROR: no se pudo leer ninguna hoja.
  error: string | null;
  hojas: HojaImportada[];
  // Las hojas de zonas de un torneo en curso, aparte de las de ranking: no tienen filas que revisar, y
  // al confirmar crean el torneo con sus partidos.
  torneos: TorneoDetectado[];
  // Los torneos que creó esta importación, con lo que quedó adentro (decisión 171): para el final y para
  // abrir su tablero.
  torneosCreados: TorneoCreado[];
  // La suma de las hojas leídas.
  conteos: ConteosImportacion;
  // Por excepción (decisión 118): las filas que se importan solas y las que van a revisión.
  seguras: number;
  aRevisar: number;
  // Lo que se crea en el circuito al confirmar (decisiones 011 y 098): las categorías y los torneos
  // del calendario que las planillas traen y el circuito no tiene, y si se enciende el ranking.
  crea: { categorias: string[]; etapas: string[]; ranking: boolean };
  // Los casilleros que cargó y que siguen en el ranking (decisión 208).
  movimientos: number;
};

export type ResultadoConfirmacion = {
  creados: number;
  vinculados: number;
  excluidos: number;
  movimientosCreados: number;
  movimientosSalteados: number;
  // Los torneos de las planillas de zonas que se crearon.
  torneosCreados: number;
};

// Deshacer borra los movimientos de la importación, los torneos que creó si no tuvieron actividad y
// los jugadores que creó, salvo los que ya tienen otra actividad (decisiones 118 y 165). Cada torneo
// que queda dice por qué.
export type TorneoDeshecho = { id: number; nombre: string; categoria: string };
export type ResultadoDeshacer = {
  movimientosBorrados: number;
  torneosBorrados: TorneoDeshecho[];
  torneosQueQuedan: (TorneoDeshecho & { motivo: string })[];
  jugadoresBorrados: number;
  jugadoresQueQuedan: number;
  // Los jugadores del padrón que la importación pasó de categoría (decisión 213): vuelven a la suya, con sus puntos.
  jugadoresQueVuelven: number;
};

// Una fila del historial de importaciones de Jugadores (decisión 171): qué creó, lo que todavía existe, y
// en qué quedó.
export type EstadoDelHistorial = 'en_revision' | 'aplicada' | 'confirmada' | 'deshecha' | 'descartada' | 'con_error';
export type ImportacionDelHistorial = {
  id: number;
  creadoEn: string;
  archivoNombre: string;
  estado: EstadoDelHistorial;
  jugadores: number;
  movimientos: number;
  torneos: number;
};
