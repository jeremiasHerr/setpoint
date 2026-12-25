import { Router } from 'express';
import {
  aceptarInvitacionSchema,
  cambiarContrasenaSchema,
  confirmarRegistroSchema,
  ingresoSchema,
  pedirCodigoSchema,
  recuperarContrasenaSchema,
  registroOrganizacionSchema,
  restablecerContrasenaSchema,
  telefonoDeLaCuentaSchema,
  verificarCodigoSchema,
} from '@setpoint/shared';
import { autenticar } from '../../middleware/autenticar';
import { limiteDeIngresoPorEmail, limiteDeIngresoPorIp, limitePorIp } from '../../middleware/limite';
import { validar } from '../../middleware/validar';
import {
  cambiarContrasena,
  ingresar,
  pedirCodigo,
  pedirCodigoDeRegistro,
  pedirRecuperacion,
  registrarOrganizacion,
  restablecerContrasena,
  verificarCodigo,
} from './auth.service';
import { cuentaDe, guardarTelefonoDeLaCuenta } from './cuenta.service';
import { aceptarInvitacion, verInvitacion } from './invitacion.service';

export const authRouter = Router();

// La organización se crea con el código que llega al email (decisión 087): primero se pide, con los
// datos del formulario, y después se confirma con el código.
authRouter.post('/registro/codigo', limitePorIp, validar(registroOrganizacionSchema), async (req, res) => {
  await pedirCodigoDeRegistro(req.body);
  res.status(204).end();
});

authRouter.post('/registro', limitePorIp, validar(confirmarRegistroSchema), async (req, res) => {
  const respuesta = await registrarOrganizacion(req.body);
  res.status(201).json(respuesta);
});

authRouter.post('/ingreso', limiteDeIngresoPorIp, validar(ingresoSchema), limiteDeIngresoPorEmail, async (req, res) => {
  res.json(await ingresar(req.body));
});

// El link con el que entra un colaborador (decisión 227): de qué circuito es, y aceptarlo.
authRouter.get('/invitacion/:codigo', limitePorIp, async (req, res) => {
  const { codigo } = req.params as { codigo: string };
  res.json(await verInvitacion(codigo));
});

authRouter.post('/invitacion/:codigo', limitePorIp, validar(aceptarInvitacionSchema), async (req, res) => {
  const { codigo } = req.params as { codigo: string };
  res.status(201).json(await aceptarInvitacion(codigo, req.body));
});

// El jugador entra con un código que le llega por email, sin contraseña (decisión 049). Pedirlo
// responde igual exista o no la cuenta.
authRouter.post('/codigo', limitePorIp, validar(pedirCodigoSchema), async (req, res) => {
  await pedirCodigo(req.body);
  res.status(204).end();
});

authRouter.post('/codigo/verificar', limitePorIp, validar(verificarCodigoSchema), async (req, res) => {
  res.json(await verificarCodigo(req.body));
});

// Manda el link para elegir una contraseña nueva. Responde igual exista o no la cuenta.
authRouter.post('/recuperar-contrasena', limitePorIp, validar(recuperarContrasenaSchema), async (req, res) => {
  await pedirRecuperacion(req.body);
  res.status(204).end();
});

authRouter.post('/restablecer-contrasena', limitePorIp, validar(restablecerContrasenaSchema), async (req, res) => {
  await restablecerContrasena(req.body);
  res.status(204).end();
});

// Con la sesión iniciada (decisión 162). El límite por IP frena a quien pruebe contraseñas con una
// sesión ajena.
authRouter.post('/cambiar-contrasena', autenticar, limitePorIp, validar(cambiarContrasenaSchema), async (req, res) => {
  await cambiarContrasena(res.locals.usuarioId, req.body);
  res.status(204).end();
});

// La app la pide al abrirse y al volver al frente: los circuitos, las inscripciones en curso y los
// avisos para mostrar una vez (decisión 054).
authRouter.get('/cuenta', autenticar, async (_req, res) => {
  res.json(await cuentaDe(res.locals.usuarioId));
});

// Su teléfono, desde la app (decisión 177). Devuelve la cuenta actualizada.
authRouter.put('/cuenta/telefono', autenticar, validar(telefonoDeLaCuentaSchema), async (req, res) => {
  res.json(await guardarTelefonoDeLaCuenta(res.locals.usuarioId, req.body));
});
