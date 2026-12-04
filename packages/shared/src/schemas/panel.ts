// El panel «El circuito» del inicio de la organización (decisión 193): lo que pasa esta semana, los
// jugadores y el primero de cada categoría. Los plazos, los cierres, los cobros y MercadoPago no
// vienen acá: ya están en el listado de torneos y en Tu circuito.
import type { ClaveCuadro } from './cuadros';

type Persona = { nombre: string; apellido: string };

// Un partido sin resultado con la fecha acordada en los próximos 7 días, de un torneo en juego.
export type PartidoDeLaSemana = {
  partidoId: number;
  torneoId: number;
  // "Verano 2026 · Tercera": la convocatoria y la categoría, como en la línea de etapas.
  torneo: string;
  // La zona ("B") en la fase de grupos; null en los cuadros.
  grupo: string | null;
  // En los cuadros, cuál y en qué ronda; null en las zonas.
  cuadro: ClaveCuadro | null;
  ronda: { ronda: number; rondas: number } | null;
  // ISO, con la hora: es la que acordaron los dos.
  fechaAcordada: string;
  jugadorA: Persona;
  jugadorB: Persona;
};

export type PanelDelCircuito = {
  // 'AAAA-MM-DD' en Argentina: el primero de los 7 días de la tira.
  desde: string;
  // De hoy a 6 días después, contados en Argentina, del más próximo al más lejano. Incluye los de
  // hoy cuya hora ya pasó y siguen sin resultado.
  semana: PartidoDeLaSemana[];
  // Del padrón: sin los perfiles pendientes ni descartados (decisión 054).
  jugadores: {
    total: number;
    // Con un usuario vinculado: ven sus partidos en la app.
    conCuenta: number;
    // Los del filtro «Sin categoría» del padrón (decisión 147).
    sinCategoria: number;
  };
  // Uno por categoría del circuito, en su orden, con el primero del ranking vigente. Vacío si el
  // circuito no lleva ranking. `primero` es null si nadie tiene puntos en esa categoría.
  ranking: { categoriaId: number; categoria: string; primero: (Persona & { jugadorId: number; puntos: number }) | null }[];
};
