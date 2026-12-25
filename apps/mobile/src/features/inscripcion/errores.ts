import { ErrorApi } from '../../lib/api';

// Lo que sale mal al inscribirse o pagar desde la app, en palabras del jugador.
export function mensajeDeError(error: Error | null): string | null {
  if (!error) return null;
  switch (error instanceof ErrorApi ? error.codigo : '') {
    case 'SIN_LUGARES':
      return 'Se ocuparon los últimos lugares mientras te anotabas.';
    case 'HAY_LUGARES':
      return 'Se liberó un lugar: ya te podés inscribir.';
    case 'RESERVA_NO_VIGENTE':
      return 'Venció la reserva. Si quedan lugares, inscribite de nuevo.';
    case 'INSCRIPCION_NO_ABIERTA':
      return 'La inscripción de este torneo ya cerró.';
    case 'YA_INSCRIPTO':
      return 'Ya estás inscripto en este torneo.';
    case 'DEVOLUCION_PENDIENTE':
      return 'Te dieron de baja y todavía falta devolverte lo que pagaste. Hablá con la organización: cuando lo resuelva, te podés volver a anotar.';
    case 'PERFIL_RESERVADO':
    case 'INSCRIPCION_EN_CURSO':
      return 'Ya tenés una inscripción en curso en este torneo. Deslizá para abajo para verla.';
    // La organización no tiene MercadoPago conectado (decisión 137).
    case 'SIN_MERCADOPAGO':
      return 'La organización todavía no puede cobrar con Mercado Pago. Escribile para pagar de otra forma.';
    case 'SIN_CONEXION':
      return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
    default:
      return 'No pudimos seguir con la inscripción. Probá de nuevo en unos minutos.';
  }
}
