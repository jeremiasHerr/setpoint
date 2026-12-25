import { z } from 'zod';

// Mismo mínimo que LARGO_MINIMO_CONTRASENA en el formulario de registro.
export const LARGO_MINIMO_CONTRASENA = 8;

export const registroOrganizacionSchema = z.object(
  {
    organizacion: z
      .string({ error: 'Escribí el nombre del circuito' })
      .trim()
      .min(2, 'Escribí el nombre del circuito')
      .max(80),
    nombre: z.string({ error: 'Escribí tu nombre' }).trim().min(1, 'Escribí tu nombre').max(80),
    // Aparte del nombre, como en el padrón (decisión 211).
    apellido: z.string({ error: 'Escribí tu apellido' }).trim().min(1, 'Escribí tu apellido').max(80),
    email: z
      .string({ error: 'Escribí tu email' })
      .trim()
      .toLowerCase()
      .pipe(z.email('El email no es válido')),
    contrasena: z
      .string({ error: 'Escribí una contraseña' })
      .min(LARGO_MINIMO_CONTRASENA, `La contraseña tiene que tener al menos ${LARGO_MINIMO_CONTRASENA} caracteres`),
  },
  { error: 'Faltan los datos del registro' },
);

export type DatosRegistroOrganizacion = z.infer<typeof registroOrganizacionSchema>;

// Se acepta con espacios ("482 913"), como se escribe en el email.
const codigoSchema = z
  .string({ error: 'Escribí el código' })
  .transform((c) => c.replace(/\s/g, ''))
  .pipe(z.string().regex(/^\d{6}$/, 'El código tiene 6 números'));

// La organización se crea recién con el código que llegó al email (decisión 087). El código se
// pide con los mismos datos, sin él: así un email que ya tiene cuenta se avisa antes de mandar nada.
export const confirmarRegistroSchema = registroOrganizacionSchema.extend({ codigo: codigoSchema });

export type DatosConfirmarRegistro = z.infer<typeof confirmarRegistroSchema>;

export const respuestaRegistroSchema = z.object({
  token: z.string(),
  usuario: z.object({ id: z.number(), email: z.string(), nombre: z.string(), apellido: z.string() }),
  organizacion: z.object({ id: z.number(), nombre: z.string(), slug: z.string() }),
  // Quien registró el circuito, o un colaborador que solo gestiona los torneos (decisión 227). La web lo
  // usa para no mostrar lo que no puede tocar; el permiso lo revisa la API.
  esTitular: z.boolean(),
});

export type RespuestaRegistro = z.infer<typeof respuestaRegistroSchema>;

// Email y contraseña: el ingreso de quien administra, en la web. Responde con la misma forma que el
// registro. El jugador entra con un código (pedirCodigoSchema).
export const ingresoSchema = z.object(
  {
    email: z
      .string({ error: 'Escribí tu email' })
      .trim()
      .toLowerCase()
      .pipe(z.email('El email no es válido')),
    contrasena: z.string({ error: 'Escribí tu contraseña' }).min(1, 'Escribí tu contraseña'),
  },
  { error: 'Faltan el email y la contraseña' },
);

export type DatosIngreso = z.infer<typeof ingresoSchema>;

// Un circuito en el que juega quien ingresa desde la app, con su perfil del padrón. Sin datos de
// contacto: es lo que queda guardado en el celular.
export const perfilDeJugadorSchema = z.object({
  jugador: z.object({
    id: z.number(),
    nombre: z.string(),
    apellido: z.string(),
    categoria: z.object({ id: z.number(), nombre: z.string() }).nullable(),
  }),
  organizacion: z.object({ id: z.number(), nombre: z.string(), slug: z.string() }),
});

export type PerfilDeJugador = z.infer<typeof perfilDeJugadorSchema>;

// La sesión del jugador en la app (decisión 039): un perfil por circuito en el que juega, del más
// viejo al más nuevo. Si hay más de uno, elige el jugador (decisión 040).
export const respuestaIngresoJugadorSchema = z.object({
  token: z.string(),
  usuario: z.object({ id: z.number(), email: z.string(), nombre: z.string() }),
  perfiles: z.array(perfilDeJugadorSchema).min(1),
});

export type RespuestaIngresoJugador = z.infer<typeof respuestaIngresoJugadorSchema>;

// Pedido del link para elegir una contraseña nueva.
export const recuperarContrasenaSchema = z.object(
  {
    email: z
      .string({ error: 'Escribí tu email' })
      .trim()
      .toLowerCase()
      .pipe(z.email('El email no es válido')),
  },
  { error: 'Falta el email' },
);

export type DatosRecuperarContrasena = z.infer<typeof recuperarContrasenaSchema>;

// Lo que manda la pantalla a la que lleva ese link.
export const restablecerContrasenaSchema = z.object(
  {
    token: z.string({ error: 'Falta el link' }).min(1, 'Falta el link'),
    contrasena: z
      .string({ error: 'Escribí una contraseña' })
      .min(LARGO_MINIMO_CONTRASENA, `La contraseña tiene que tener al menos ${LARGO_MINIMO_CONTRASENA} caracteres`),
  },
  { error: 'Faltan el link y la contraseña' },
);

export type DatosRestablecerContrasena = z.infer<typeof restablecerContrasenaSchema>;

// Con la sesión iniciada, desde el círculo de las iniciales (decisión 162). Pide la actual para que
// una sesión abierta en una compu ajena no alcance para quedarse con la cuenta.
export const cambiarContrasenaSchema = z.object(
  {
    contrasenaActual: z.string({ error: 'Escribí tu contraseña actual' }).min(1, 'Escribí tu contraseña actual'),
    contrasenaNueva: z
      .string({ error: 'Escribí una contraseña nueva' })
      .min(LARGO_MINIMO_CONTRASENA, `La contraseña tiene que tener al menos ${LARGO_MINIMO_CONTRASENA} caracteres`),
  },
  { error: 'Faltan la contraseña actual y la nueva' },
);

export type DatosCambiarContrasena = z.infer<typeof cambiarContrasenaSchema>;

// Cambiar la contraseña cierra todas las sesiones de la cuenta: este token es para la que la cambió
// (decisión 229).
export type SesionRenovada = { token: string };

// El jugador entra sin contraseña: pide un código de 6 dígitos que le llega por email y lo
// escribe en la misma pantalla (decisión 049).
export const pedirCodigoSchema = z.object(
  {
    email: z
      .string({ error: 'Escribí tu email' })
      .trim()
      .toLowerCase()
      .pipe(z.email('El email no es válido')),
  },
  { error: 'Falta el email' },
);

export type DatosPedirCodigo = z.infer<typeof pedirCodigoSchema>;

export const verificarCodigoSchema = z.object(
  {
    email: z
      .string({ error: 'Escribí tu email' })
      .trim()
      .toLowerCase()
      .pipe(z.email('El email no es válido')),
    codigo: codigoSchema,
  },
  { error: 'Faltan el email y el código' },
);

export type DatosVerificarCodigo = z.infer<typeof verificarCodigoSchema>;

// Con el código correcto: la sesión y los circuitos en los que juega. A diferencia del ingreso con
// contraseña, `perfiles` puede venir vacío: quien se inscribe por primera vez todavía no tiene.
export const respuestaCodigoSchema = z.object({
  token: z.string(),
  usuario: z.object({ id: z.number(), email: z.string(), nombre: z.string() }),
  perfiles: z.array(perfilDeJugadorSchema),
});

export type RespuestaCodigo = z.infer<typeof respuestaCodigoSchema>;

// Lo que la app pide al abrirse y al volver al frente (decisión 054): los circuitos en los que
// juega, las inscripciones que todavía no son un circuito y los avisos para mostrar una vez.
export type InscripcionEnCurso = {
  inscripcionId: number;
  organizacion: { nombre: string; slug: string };
  torneo: string;
  categoria: string;
  // en_lista_espera: anotado con el cupo lleno, hasta que le toca un lugar o se confirma el sorteo
  // (decisión 132). Cuando le toca, pasa a reservando.
  estado: 'solicitada' | 'aprobada' | 'reservando' | 'en_lista_espera';
  reservaVence: string | null;
  // En la lista de espera: su puesto (1 es el próximo) y las horas que tendrá para pagar cuando le
  // toque (decisión 076). null en los otros estados.
  listaDeEspera: { puesto: number; horas: number } | null;
};

export type AvisoDeInscripcion = {
  inscripcionId: number;
  organizacion: { nombre: string; slug: string };
  torneo: string;
  categoria: string;
  motivo: 'no_aprobada' | 'vencida';
};

export type Cuenta = {
  usuario: { id: number; email: string; nombre: string; telefono: string | null };
  perfiles: PerfilDeJugador[];
  enCurso: InscripcionEnCurso[];
  avisos: AvisoDeInscripcion[];
};

// El teléfono que carga el jugador desde la app, antes de tener circuito (decisión 177). Pasa al
// perfil del padrón cuando se vincula, y gana sobre el de la organización.
export const telefonoDeLaCuentaSchema = z.object({
  telefono: z
    .string({ error: 'Escribí tu teléfono' })
    .trim()
    .min(1, 'Escribí tu teléfono')
    .max(30, 'Como máximo 30 caracteres')
    .refine((valor) => /^[\d\s+()-]+$/.test(valor), 'Usá solo números, espacios y +')
    .refine((valor) => valor.replace(/\D/g, '').length >= 8, 'Revisá el número: le faltan dígitos'),
});
export type TelefonoDeLaCuenta = z.infer<typeof telefonoDeLaCuentaSchema>;
