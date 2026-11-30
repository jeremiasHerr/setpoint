import { z } from 'zod';
import type { EstadoImportacion } from './importacion';

// La planilla de zonas de un torneo en curso, como la exporta POLENTA a PDF: una grilla por zona, con
// los resultados de cada cruce y, al lado, los totales. Se lee con IA, se audita contra la grilla y se
// muestra; todavía no crea nada.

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

// --- Lo que devuelve la API: los torneos detectados en la importación ---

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
};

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
};
