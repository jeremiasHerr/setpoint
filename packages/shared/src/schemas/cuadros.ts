// Cuadros eliminatorios de un torneo (F08). Los arma la API al cerrar las zonas
// (docs/decisiones/022, 023 y 026); la web y la app solo los muestran.

// En la interfaz, "complementaria" se muestra con el nombre del cuadro consuelo.
export const clavesCuadro = ['campeonato', 'complementaria'] as const;
export type ClaveCuadro = (typeof clavesCuadro)[number];

// Mismos valores que el enum EstadoPartido de Prisma, en minúsculas.
export const estadosPartido = [
  'pendiente_coordinacion',
  'anotada',
  'confirmada',
  'jugada',
  'vencida',
  'walkover',
  'abandono',
  // Ninguno se presentó: sin ganador (decisión 135).
  'doble_walkover',
  'cancelada',
] as const;
export type EstadoPartido = (typeof estadosPartido)[number];

// Una zona tiene resultados desde que algún partido se jugó o se resolvió: jugado, W.O., abandono o
// doble W.O. Antes, la tabla está en el orden del sorteo y no dice quién clasifica (decisión 179).
const CON_RESULTADO: EstadoPartido[] = ['jugada', 'walkover', 'abandono', 'doble_walkover'];

export function zonaConResultados(partidos: { estado: EstadoPartido }[]) {
  return partidos.some((p) => CON_RESULTADO.includes(p.estado));
}

// Una zona terminó cuando no le queda nada por jugar: cada partido tiene resultado o se canceló. Recién
// ahí se dice quién no clasifica (decisión 217).
export function zonaTerminada(partidos: { estado: EstadoPartido }[]) {
  return partidos.every((p) => CON_RESULTADO.includes(p.estado) || p.estado === 'cancelada');
}

export type JugadorDelCuadro = { jugadorId: number; nombre: string; apellido: string };

export type PartidoDelCuadro = {
  id: number;
  ronda: number; // 1 es la primera ronda; la última es la final
  ordenEnRonda: number; // de arriba hacia abajo del cuadro
  // null hasta que llega el ganador del partido anterior.
  jugadorA: JugadorDelCuadro | null;
  jugadorB: JugadorDelCuadro | null;
  ganadorId: number | null;
  estado: EstadoPartido;
  // 'AAAA-MM-DD'
  fechaLimite: string | null;
  // Fecha y hora que anotaron los jugadores (F14), en ISO. null mientras no la coordinaron.
  fechaAcordada: string | null;
  // Pasó la fecha límite sin fecha acordada ni resultado: lo resuelve la organización (decisión 152).
  plazoCumplido: boolean;
  // El club registrado o la sede escrita a mano. null si todavía no se sabe.
  sede: string | null;
  // En un super tie-break, gamesA y gamesB son los puntos. Un W.O. no tiene sets (decisión 016),
  // y un abandono tampoco (decisión 059); los cargados antes pueden traer lo que se jugó.
  sets: { gamesA: number; gamesB: number; esSuperTieBreak: boolean }[];
};

export type CuadroEliminatorio = {
  cuadro: ClaveCuadro;
  // Rondas del cuadro, contando la primera aunque los byes la dejen incompleta: quien tiene
  // bye no juega la primera ronda y ese partido no existe (decisión 023).
  rondas: number;
  partidos: PartidoDelCuadro[];
};

// A dónde va el ganador: el partido k de una ronda alimenta al ⌈k/2⌉ de la siguiente, como
// jugador A si k es impar y como B si es par. La API arma el cuadro con esta regla, y la web la
// usa para saber quién pasa directo donde hubo un bye (decisión 083).
export function lugarSiguiente(ordenEnRonda: number) {
  return { ordenEnRonda: Math.ceil(ordenEnRonda / 2), lado: ordenEnRonda % 2 === 1 ? 'A' : 'B' } as const;
}

export type Cuadros = {
  torneoId: number;
  // Nombre de la organización, para el encabezado de la página pública.
  organizacion: string;
  // Cómo llama la organización a su cuadro consuelo (07 §1.2).
  nombreCuadroConsuelo: string;
  // "Primavera 2026 · Tercera"
  nombre: string;
  // Los primeros de cada zona que van al cuadro principal; el resto, al consuelo si lo hay.
  clasificadosPorGrupo: number;
  // Cuántos entraron al Campeonato por el puesto siguiente (decisión 164). 0 si no se completó.
  completanElCampeonato: number;
  // Sin cuadro consuelo, o si no le alcanzaron los jugadores, hay uno solo.
  cuadros: CuadroEliminatorio[];
};
