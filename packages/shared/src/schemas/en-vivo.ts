// El torneo en vivo (F10): las zonas y el calendario de un torneo, para cualquiera con el enlace.
// Los cuadros salen de su propia ruta (ver cuadros.ts). Ninguna pantalla pública muestra datos
// de contacto: los jugadores van sin teléfono ni email.
import type { ClaveCuadro, EstadoPartido, JugadorDelCuadro } from './cuadros';
import type { FilaDePosiciones } from './posiciones';

export type PartidoEnVivo = {
  id: number;
  // En la fase de grupos, la zona; en los cuadros, el cuadro y la ronda.
  grupo: string | null;
  cuadro: ClaveCuadro | null;
  ronda: number | null;
  // null en un partido de cuadro que espera al ganador de la ronda anterior.
  jugadorA: JugadorDelCuadro | null;
  jugadorB: JugadorDelCuadro | null;
  ganadorId: number | null;
  estado: EstadoPartido;
  // Fecha y hora anotadas por los jugadores o la organización (F14), en ISO.
  fechaAcordada: string | null;
  // Pasó la fecha límite sin fecha acordada ni resultado: lo resuelve la organización (decisión 152).
  plazoCumplido: boolean;
  // El club registrado o la sede escrita a mano.
  sede: string | null;
  sets: { gamesA: number; gamesB: number; esSuperTieBreak: boolean }[];
};

export type ZonaEnVivo = {
  grupo: string;
  filas: FilaDePosiciones[];
  partidos: PartidoEnVivo[];
};

// Los del puesto siguiente a los clasificados de todas las zonas, en el orden de la comparación entre
// zonas (decisión 164): con 2 clasificados por zona, los terceros. Las filas son las de una zona, con
// `posicion` en esta tabla y los números que cuentan para compararlos.
export type MejoresDelPuestoSiguiente = {
  // El puesto en cada zona: 3 son los terceros.
  puesto: number;
  // Cuántos de los primeros entran a Campeonato.
  entran: number;
  // Hay zonas de 3 y de 4: en las de 4 se descartó el partido contra el último (decisión 018).
  conDescarte: boolean;
  filas: (FilaDePosiciones & { grupo: string })[];
};

// Cómo va la tarjeta del ranking de un torneo terminado (decisión 222): con flechas si fue el último
// que se cerró en su categoría, el de hoy si después se cerró otro, igual que estaba si el torneo no
// suma, o sin los puntos todavía si falta cerrarlo.
export type CasoDelRanking = 'con_cambios' | 'de_hoy' | 'no_suma' | 'sin_cerrar';

export type FilaDelRankingDelTorneo = {
  jugadorId: number;
  nombre: string;
  apellido: string;
  puesto: number;
  puntos: number;
  // El puesto sin los puntos de este torneo, para la flecha. null fuera de con_cambios.
  puestoAntes: number | null;
};

export type RankingDelTorneoTerminado = {
  caso: CasoDelRanking;
  // Con de_hoy, si es porque después se cerró otro. false si este torneo no dejó puntos.
  huboOtrosDespues: boolean;
  // Como el ranking público: los que hoy están en la categoría, por puesto y apellido.
  filas: FilaDelRankingDelTorneo[];
};

export type TorneoTerminado = {
  cerrado: boolean;
  // Cuándo lo cerró la organización, en ISO. null si no cerró o si es de antes de guardarlo.
  cerradoEn: string | null;
  // null si la organización no lleva ranking o el torneo es suelto.
  ranking: RankingDelTorneoTerminado | null;
};

export type TorneoEnVivo = {
  torneoId: number;
  // Nombre de la organización, para el encabezado de la página pública.
  organizacion: string;
  // Cómo llama la organización a su cuadro consuelo (07 §1.2).
  nombreCuadroConsuelo: string;
  // Sin ranking, la posición de siembra salió al azar del sorteo: lo usa la explicación del desempate.
  usaRanking: boolean;
  // "Primavera 2026 · Tercera"
  nombre: string;
  // Para el link al ranking de su categoría (decisión 222). null si es de un torneo suelto.
  categoria: { id: number; nombre: string } | null;
  // Con las finales de todos los cuadros jugadas; null mientras falte alguna.
  terminado: TorneoTerminado | null;
  // La línea de corte: los primeros clasificanPorGrupo van al cuadro principal.
  clasificanPorGrupo: number;
  tieneComplementaria: boolean;
  completarCampeonato: boolean;
  // Con las zonas cerradas, los cuadros ya están armados.
  hayCuadros: boolean;
  // Rondas de cada cuadro, para nombrar la ronda de un partido ("cuartos", "final").
  rondas: Partial<Record<ClaveCuadro, number>>;
  zonas: ZonaEnVivo[];
  // null si el torneo no completa el Campeonato, o si no hace falta (decisión 164).
  mejoresDelPuestoSiguiente: MejoresDelPuestoSiguiente | null;
  // Los partidos con fecha, del más próximo al más lejano. Los jugados quedan, con su resultado.
  calendario: PartidoEnVivo[];
  // Los que todavía no tienen fecha ni resultado y ya tienen a sus dos jugadores.
  sinFecha: number;
};
