import type {
  DatosAceptarInvitacion,
  DatosCambiarContrasena,
  DatosConfirmarRegistro,
  DatosIngreso,
  DatosRegistroOrganizacion,
  DatosRestablecerContrasena,
  InvitacionRecibida,
  RespuestaRegistro,
  SesionRenovada,
} from '@setpoint/shared';
import { pedir } from '../../lib/api';

// La organización se crea con el código que llega al email (decisión 087).
export function pedirCodigoDeRegistro(datos: DatosRegistroOrganizacion) {
  return pedir<null>('POST', '/api/auth/registro/codigo', datos);
}

export function registrarOrganizacion(datos: DatosConfirmarRegistro) {
  return pedir<RespuestaRegistro>('POST', '/api/auth/registro', datos);
}

export function ingresar(datos: DatosIngreso) {
  return pedir<RespuestaRegistro>('POST', '/api/auth/ingreso', datos);
}

// La invitación a organizar que llega por email (decisión 227).
export function verInvitacion(codigo: string) {
  return pedir<InvitacionRecibida>('GET', `/api/auth/invitacion/${encodeURIComponent(codigo)}`);
}

export function aceptarInvitacion(codigo: string, datos: DatosAceptarInvitacion) {
  return pedir<RespuestaRegistro>('POST', `/api/auth/invitacion/${encodeURIComponent(codigo)}`, datos);
}

// Responde igual exista o no la cuenta: la pantalla no puede saber si el mail salió.
export function pedirRecuperacion(email: string) {
  return pedir<null>('POST', '/api/auth/recuperar-contrasena', { email });
}

// Cierra las otras sesiones de la cuenta y devuelve el token con el que sigue esta (decisión 229).
export function cambiarContrasena(datos: DatosCambiarContrasena) {
  return pedir<SesionRenovada>('POST', '/api/auth/cambiar-contrasena', datos);
}

export function restablecerContrasena(datos: DatosRestablecerContrasena) {
  return pedir<null>('POST', '/api/auth/restablecer-contrasena', datos);
}
