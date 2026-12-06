// Tus torneos, en la app del jugador (decisión 182): los torneos del circuito y los sueltos en los
// que está, en cualquier momento, y los que tienen la inscripción abierta y en los que se puede anotar.
import type { EstadoDeLaInscripcion } from './pago';

// En qué momento está el torneo, visto desde el jugador.
export type MomentoDelTorneo = 'inscripcion' | 'por_sortear' | 'en_juego' | 'terminado';

export type TorneoDelJugador = {
  id: number;
  // "Primavera 2026" o el nombre del torneo suelto.
  nombre: string;
  categoria: string;
  // Ajeno al circuito, con sus propias categorías, y no suma al ranking (decisión 089).
  suelto: boolean;
  momento: MomentoDelTorneo;
  // Con el torneo en juego: si se juegan las zonas o los cuadros.
  fase: 'zonas' | 'cuadros' | null;
  // Su inscripción. null si todavía no se anotó, o si la que tenía ya no cuenta (vencida,
  // cancelada, rechazada): con la inscripción abierta, se puede anotar.
  miInscripcion: EstadoDeLaInscripcion | null;
  // Su grupo, si ya se sorteó.
  grupo: string | null;
  cierreInscripcion: string | null;
  fechaInicio: string | null;
  cupo: number;
  // Pagadas y reservas vigentes: lo mismo que cuenta la página del torneo.
  ocupados: number;
  // Si con el cupo lleno se puede anotar en la lista de espera, y las horas que tendría para pagar
  // cuando le toque un lugar (decisiones 076 y 198). null si el torneo no tiene lista.
  listaDeEspera: { horas: number } | null;
  // En pesos. 0 si es gratis.
  precio: number;
  cantidadGrupos: number;
  clasificanPorGrupo: number;
  tieneComplementaria: boolean;
  // La página del torneo en la web, la que se comparte por el grupo (decisión 140).
  link: string;
  // Con la inscripción abierta, sin anotarse, y publicado hace menos de una semana.
  nuevo: boolean;
};

export type MisTorneos = { torneos: TorneoDelJugador[] };
