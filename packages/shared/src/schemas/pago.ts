import { z } from 'zod';

// El pago de la inscripción (F12, 05-pagos.md).

// solicitada, aprobada y no_aprobada son de los torneos con aprobación (decisión 054).
// lista_terminada: seguía en la lista de espera cuando se confirmó el sorteo (decisión 082).
export type EstadoDeLaInscripcion =
  | 'solicitada'
  | 'aprobada'
  | 'no_aprobada'
  | 'en_lista_espera'
  | 'lista_terminada'
  | 'reservando'
  | 'pagada'
  | 'vencida'
  | 'rechazada'
  | 'cancelada';

// Lo que muestra la pantalla de pago: la espera, el final y los errores.
export type InscripcionParaPagar = {
  id: number;
  estado: EstadoDeLaInscripcion;
  reservaVence: string | null;
  torneo: { id: number; nombre: string; categoria: string; organizacion: { nombre: string; slug: string } };
  jugador: { nombre: string; apellido: string };
  precio: number;
  // El email verificado de la persona, al que va el comprobante.
  email: string;
  // Con PAGO_SIMULADO, la pantalla ofrece aprobar o rechazar el pago (decisiones 053 y 138).
  pagoSimulado: boolean;
  // Si se anotó en la lista de espera (F13): las horas que tiene para pagar cuando le toca un lugar
  // (decisión 076) y, mientras espera, en qué puesto está y cómo está el cupo. null si nunca estuvo.
  listaDeEspera: { horas: number; espera: { posicion: number; ocupados: number; cupo: number } | null } | null;
};

// El link del checkout de MercadoPago. null si el pago es simulado o si el torneo es gratis.
export type InicioDePago = { url: string | null };

// Desde dónde se abre el checkout. La app quiere volver a ella misma y no a la página de la web
// (decisión 198). Sin cuerpo, como lo manda la web, es la web.
export const iniciarPagoSchema = z
  .object({ desde: z.enum(['web', 'app'], { error: 'Desde la web o la app' }).default('web') })
  .default({ desde: 'web' });
export type DatosIniciarPago = z.infer<typeof iniciarPagoSchema>;

// El link con el que la página de la vuelta del checkout abre la app (decisión 198). La app lo
// espera para cerrar la pestaña de MercadoPago, y el router no navega con él.
export const VUELTA_DEL_PAGO_EN_LA_APP = 'setpoint://vuelta-del-pago';

// La cuenta de MercadoPago con la que cobra la organización (decisión 137). Va en Tu circuito.
export type CuentaMercadoPago = {
  // Si esta instalación tiene las credenciales de la aplicación de Setpoint en MercadoPago.
  disponible: boolean;
  // Con PAGO_SIMULADO, ningún pago pasa por MercadoPago (decisión 138).
  pagoSimulado: boolean;
  conectada: { nombre: string | null; desde: string } | null;
};

// El link para autorizar a Setpoint en MercadoPago.
export type ConexionMercadoPago = { url: string };

// Cómo volvió la organización de MercadoPago: la API redirige a Tu circuito con ?mercadopago=.
export const VUELTAS_DE_MERCADOPAGO = ['conectada', 'cancelada', 'vencida', 'otra-cuenta-con-pagos', 'error'] as const;
export type VueltaDeMercadoPago = (typeof VUELTAS_DE_MERCADOPAGO)[number];

export const pagoSimuladoSchema = z.object({ resultado: z.enum(['aprobado', 'rechazado']) }, { error: 'Falta el resultado' });
export type DatosPagoSimulado = z.infer<typeof pagoSimuladoSchema>;

// La notificación que manda MercadoPago al webhook. No se confía en ella: solo dice qué pago
// consultar (05-pagos §5).
export const notificacionMercadoPagoSchema = z.object({
  type: z.string(),
  data: z.object({ id: z.union([z.string(), z.number()]).transform(String) }),
});

// Lo que se usa del pago que devuelve la API de MercadoPago.
export const pagoMercadoPagoSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  status: z.string(),
  external_reference: z.string().nullable(),
  transaction_amount: z.number(),
  currency_id: z.string().optional(),
});

export type PagoMercadoPago = z.infer<typeof pagoMercadoPagoSchema>;
