import { z } from 'zod';
import { LARGO_MINIMO_CONTRASENA } from './registro';

// Quienes ayudan a organizar (decisión 227): el titular los invita por email desde Tu circuito, y
// gestionan los torneos. No tocan Mercado Pago, la configuración ni el padrón.
export const invitarColaboradorSchema = z.object(
  {
    email: z
      .string({ error: 'Escribí el email' })
      .trim()
      .toLowerCase()
      .pipe(z.email('El email no es válido')),
  },
  { error: 'Falta el email' },
);

export type DatosInvitarColaborador = z.infer<typeof invitarColaboradorSchema>;

// Entre los que ya entraron y los invitados.
export const MAXIMO_COLABORADORES = 10;

export type Colaboradores = {
  colaboradores: { id: number; nombre: string; apellido: string; email: string }[];
  // Los que todavía no entraron. `vencida`: el link ya no sirve, hay que invitar de nuevo.
  invitaciones: { id: number; email: string; vencida: boolean }[];
};

// Lo que ve quien abre el link del email, antes de aceptar.
export type InvitacionRecibida = {
  organizacion: string;
  email: string;
  // conocido: ya tiene cuenta con nombre, como un jugador. Solo elige una contraseña.
  // con_contrasena: ya entró alguna vez a la web. Pone la suya.
  cuenta: 'nueva' | 'conocida' | 'con_contrasena';
};

export const aceptarInvitacionSchema = z.object(
  {
    // Solo los pide una cuenta nueva: los revisa la API, que sabe si lo es.
    nombre: z.string().trim().max(80).optional(),
    apellido: z.string().trim().max(80).optional(),
    contrasena: z
      .string({ error: 'Escribí una contraseña' })
      .min(LARGO_MINIMO_CONTRASENA, `La contraseña tiene que tener al menos ${LARGO_MINIMO_CONTRASENA} caracteres`),
  },
  { error: 'Falta la contraseña' },
);

export type DatosAceptarInvitacion = z.infer<typeof aceptarInvitacionSchema>;
