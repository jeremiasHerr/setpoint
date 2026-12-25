import { z } from 'zod';
import type { ComoSeVinculo } from './revision';

const nombre = z.string({ error: 'Escribí el nombre' }).trim().min(1, 'Escribí el nombre').max(60);
const apellido = z.string({ error: 'Escribí el apellido' }).trim().min(1, 'Escribí el apellido').max(60);

// La categoría viaja por nombre, igual que en la configuración del circuito. null = sin categoría.
const categoria = z.string().trim().min(1).max(40).nullable();

const telefono = z.string().trim().max(30, 'Como máximo 30 caracteres');

// Para mandarle sus torneos y vincular su perfil cuando entre (decisión 174). Vacío es sin email; se guarda en minúscula, como la cuenta.
const email = z
  .string()
  .trim()
  .toLowerCase()
  .max(120, 'Como máximo 120 caracteres')
  .refine((valor) => valor === '' || z.email().safeParse(valor).success, 'El email no es válido');

export const crearJugadorSchema = z.object(
  { nombre, apellido, categoria, telefono: telefono.default(''), email: email.default('') },
  { error: 'Faltan los datos del jugador' },
);

export type DatosCrearJugador = z.infer<typeof crearJugadorSchema>;

// Edición parcial: solo se toca lo que llega. `activo: false` es la baja; `true`, la reactivación.
export const editarJugadorSchema = z
  .object(
    { nombre, apellido, categoria, telefono, email, activo: z.boolean() },
    { error: 'Faltan los datos del jugador' },
  )
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, 'No hay nada para cambiar');

export type DatosEditarJugador = z.infer<typeof editarJugadorSchema>;

// Una fila del padrón, tal como la ve la organización. Incluye el teléfono:
// nunca se usa en una respuesta pública.
export type JugadorPadron = {
  id: number;
  nombre: string;
  apellido: string;
  categoria: string | null;
  telefono: string;
  // El email que le cargó la organización, vacío si no tiene. Con cuenta, vale el de la cuenta.
  email: string;
  activo: boolean;
  puntos: number;
  // Puesto en el ranking de su categoría. null si está de baja o no tiene categoría.
  puesto: number | null;
  partidos: number;
  creadoEn: string;
  // La cuenta de jugador que reclamó este perfil del padrón. null si nadie lo vinculó.
  // La organización la ve para poder revertir una vinculación equivocada.
  cuenta: { nombre: string; email: string } | null;
  // El código de su link personal (decisión 050). null hasta que se comparte por primera vez.
  codigoLink: string | null;
  // La edición con la inscripción abierta en su categoría, si hay una sola: el mensaje del link la
  // nombra.
  edicionAbierta: string | null;
  // Si su vinculación quedó para revisar (decisión 051): posible homónimo o reclamada por otra cuenta.
  revision: 'homonimo' | 'reclamo' | null;
  // Cuándo y cómo se vinculó la cuenta. null sin cuenta, o en una vinculación anterior a guardarlos.
  vinculadoEn: string | null;
  vinculadoPor: ComoSeVinculo | null;
  // Con cuenta: sus inscripciones que todavía cuentan, pagadas o reservando, para el panel.
  inscripciones: { torneo: string; estado: 'pagada' | 'reservando' }[];
};

// Al agregarlo o editarlo. Con el email nuevo le sale un mail con sus torneos, salvo que el circuito ya
// haya llegado al tope del día: el email se guarda igual y el mail queda sin mandar (decisión 228).
export type JugadorGuardado = JugadorPadron & { mailSinMandar: boolean };

// La visita al padrón que se acaba de guardar devuelve la anterior: "Nuevas" son las vinculaciones
// de después (decisión 083). null la primera vez.
export type VisitaPadron = { anterior: string | null };

// Unir a un jugador repetido con el que queda (decisión 187). El que queda es el del menú desde el
// que se abre; `nombreDe` dice con cuál de los dos nombres queda.
export const unirJugadoresSchema = z.object(
  { otroId: z.number().int().positive(), nombreDe: z.enum(['este', 'otro']) },
  { error: 'Faltan los datos de la unión' },
);

export type DatosUnirJugadores = z.infer<typeof unirJugadoresSchema>;

// Lo que pasaría al unir, calculado sin escribir nada: con eso el modal dice los números reales
// antes de confirmar. Con impedimentos no se puede unir, y cada uno es un texto para mostrar tal cual.
export type SimulacionUnion = {
  queda: { id: number; nombre: string; apellido: string };
  otro: { id: number; nombre: string; apellido: string };
  // Los torneos de las inscripciones que pasan, con el nombre de la edición.
  inscripciones: string[];
  partidos: number;
  movimientos: number;
  resultadosPropuestos: number;
  // Si el que queda toma la cuenta vinculada del otro.
  pasaLaCuenta: boolean;
  impedimentos: string[];
};

// Un casillero del ranking de un jugador, en su categoría, para corregirlo desde el padrón
// (decisión 212). Uno por torneo del calendario, en el orden del calendario.
export type CasilleroDelJugador = {
  etapaId: number;
  // El torneo del calendario: "Primavera".
  etapa: string;
  // El año de la edición que ocupa el casillero, o la que ocuparía la corrección si está vacío.
  anio: number;
  // null: vacío.
  puntos: number | null;
  // planilla: vino de la importación. a_mano: corregido desde el padrón. torneo: de un torneo jugado
  // en Setpoint, que se corrige desde su resultado (decisión 055).
  origen: 'planilla' | 'a_mano' | 'torneo' | 'vacio';
  // Corregido a mano: lo que tenía antes. null si estaba vacío.
  antes: number | null;
  // De qué torneo salieron los puntos; vacío y sin corregir, el torneo jugado en Setpoint que no jugó.
  torneo: string | null;
  corregible: boolean;
};

export type PuntosDelJugador = {
  categoria: string;
  total: number;
  casilleros: CasilleroDelJugador[];
};

export const corregirCasilleroSchema = z.object(
  {
    puntos: z
      .number({ error: 'Escribí los puntos' })
      .int('Los puntos son un número entero')
      .min(0, 'Los puntos no pueden ser negativos')
      .max(9999, 'Como máximo 9999'),
  },
  { error: 'Faltan los puntos' },
);

export type DatosCorregirCasillero = z.infer<typeof corregirCasilleroSchema>;
