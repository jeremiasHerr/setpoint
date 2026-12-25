// Cuándo juego, en la app del jugador (F11): docs/pantallas/jugador/cuando-juego.html. Sus
// partidos del torneo en curso, desde su lado: el rival, la fecha, dónde y cómo le fue.
import { z } from 'zod';
import type { AccionDeFecha, QuienAnoto } from './coordinacion';
import type { SistemaDeJuego } from './resultado';

export type RivalDelPartido = {
  // Para pedir el cara a cara con él (F18).
  jugadorId: number;
  nombre: string;
  apellido: string;
  // Solo para un partido que todavía no se jugó: es para escribirle y coordinar (decisión 046).
  telefono: string | null;
};

export type PartidoDelJugador = {
  id: number;
  // "zona C", "campeonato · semifinales". Si juega más de un torneo, con el nombre adelante.
  instancia: string;
  // null en un cuadro, mientras no se sabe quién viene de la ronda anterior.
  rival: RivalDelPartido | null;
  // PENDIENTE_COORDINACION, ANOTADA, CONFIRMADA, JUGADA, WALKOVER, ABANDONO...
  estado: string;
  fechaAcordada: string | null;
  fechaLimite: string | null;
  // Quién anotó la fecha que está ahora (F14). Con 'rival' y estado ANOTADA, le toca confirmar.
  anotadaPor: QuienAnoto | null;
  // Qué puede hacer con la fecha desde la app: anotarla, cambiarla o reprogramarla. null si no
  // puede (ya se jugó, venció el plazo, no le quedan reprogramaciones o falta poco).
  accionDeFecha: AccionDeFecha | null;
  // "Club Alta Barda · cancha 3", o lo que se haya escrito como sede.
  sede: string | null;
  // Con resultado: si ganó y el marcador desde su lado, "6-3 4-6 10-7" o "W.O.".
  resultado: { gano: boolean; marcador: string } | null;
  // El resultado que cargó uno de los dos y todavía no cuenta (decisión 127): pendiente de que lo
  // confirme el otro, o rechazado. null si no hay, o si el partido ya tiene resultado.
  resultadoPropuesto: ResultadoPropuestoDelPartido | null;
  // Si puede cargar el resultado desde la app: la organización lo permite, el partido tiene a los
  // dos jugadores y todavía no tiene resultado, y el rival no cargó uno que esté esperando su respuesta.
  puedeCargarResultado: boolean;
};

export type ResultadoPropuestoDelPartido = {
  id: number;
  // Quién lo cargó: si es 'rival' y está pendiente, le toca confirmarlo o rechazarlo.
  cargadoPor: 'yo' | 'rival';
  estado: 'pendiente' | 'rechazado';
  // Desde su lado, como `resultado`.
  gano: boolean;
  marcador: string;
};

// Lo que necesita la pantalla Cargar el resultado (decisión 127): el partido desde el lado del
// jugador, y el sistema de juego del torneo para validar los sets antes de mandarlos.
export type CargaDelResultado = {
  partido: PartidoDelJugador;
  yo: { jugadorId: number; nombre: string; apellido: string };
  // Si el jugador es el A del partido: los sets se mandan con los games de A primero.
  esA: boolean;
  sistema: SistemaDeJuego;
};

export type MisPartidos = {
  // Los torneos en juego en los que está: casi siempre uno. Dos, si el siguiente arranca
  // mientras se juegan las eliminatorias del anterior.
  torneos: string[];
  partidos: PartidoDelJugador[];
};

// Su teléfono frente a sus rivales (decisión 128). cargado: si la organización tiene su teléfono en
// el padrón; mostrar: lo que eligió, o null si todavía no vio el aviso.
// numero: el de su perfil en este circuito, para mostrárselo en el menú de la cuenta (decisión 184).
// sinPasar: el circuito lo sumó por email y no le pasó el teléfono de su cuenta (decisión 230). Con
// respuesta null todavía no contestó, y la app pregunta; con false dijo que no, y lo puede cambiar.
export type MiTelefono = {
  cargado: boolean;
  numero: string | null;
  mostrar: boolean | null;
  sinPasar: { numero: string; respuesta: false | null } | null;
};

// partidos null: el jugador no está en ningún torneo en juego.
export type RespuestaMisPartidos = { partidos: MisPartidos | null; miTelefono: MiTelefono };

// Mostrar o no su teléfono a los rivales (decisión 128).
export const preferenciaTelefonoSchema = z.object({ mostrar: z.boolean() });
export type PreferenciaTelefono = z.infer<typeof preferenciaTelefonoSchema>;

// Pasarle o no el teléfono de su cuenta al circuito que lo sumó por email (decisión 230).
export const pasarTelefonoSchema = z.object({ pasar: z.boolean() });
export type DatosPasarTelefono = z.infer<typeof pasarTelefonoSchema>;
