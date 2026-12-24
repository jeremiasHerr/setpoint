import type { Contacto } from './circuito';
import type { JugadorDelCuadro } from './cuadros';

// La página del circuito, setpoint.com.ar/<slug>, para cualquiera sin cuenta (decisión 226): qué se
// puede jugar, qué se está jugando, quién va primero y quién ganó. De los jugadores, solo el nombre.

export type TorneoAbierto = {
  id: number;
  slugPublico: string | null;
  // "Primavera 2026 · Tercera"
  nombre: string;
  // 'AAAA-MM-DD'.
  cierreInscripcion: string | null;
  precio: number;
  cupo: number;
  ocupados: number;
  tieneListaEspera: boolean;
};

export type TorneoEnJuego = {
  id: number;
  nombre: string;
  // En sorteo, la inscripción ya cerró y todavía no hay zonas.
  momento: 'sorteo' | 'zonas' | 'cuadros';
  // Los partidos de ese momento, no los de todo el torneo. 0 de 0 en el sorteo.
  jugados: number;
  partidos: number;
};

export type PrimerosDeLaCategoria = {
  categoriaId: number;
  categoria: string;
  // Hasta tres filas de la tabla, solo con puntos. Con un empate puede haber dos primeros.
  filas: { jugadorId: number; puesto: number; nombre: string; apellido: string; puntos: number }[];
};

export type CampeonDelTorneo = {
  torneoId: number;
  nombre: string;
  // El día en que se cerró o, si falta cerrarlo, el de la final. 'AAAA-MM-DD'.
  termino: string | null;
  campeon: JugadorDelCuadro;
  // El del cuadro consuelo. null si el torneo no lo tuvo.
  campeonDelConsuelo: JugadorDelCuadro | null;
};

export type CircuitoPublico = {
  nombre: string;
  slug: string;
  usaRanking: boolean;
  nombreCuadroConsuelo: string;
  // "Segunda", "Tercera". Sin las de los torneos sueltos.
  categorias: string[];
  contactos: Contacto[];
  // Primero los que tienen lugar y, entre ellos, el que cierra antes.
  abiertos: TorneoAbierto[];
  // El que arrancó último, primero.
  enJuego: TorneoEnJuego[];
  // Las categorías que ya tienen puntos. Vacío si el circuito no lleva ranking.
  primeros: PrimerosDeLaCategoria[];
  // El último en terminar, primero.
  campeones: CampeonDelTorneo[];
};
