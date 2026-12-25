import { RolAdmin } from '@prisma/client';
import bcrypt from 'bcryptjs';
import type { DatosAceptarInvitacion, InvitacionRecibida, RespuestaRegistro } from '@setpoint/shared';
import { prisma } from '../../lib/prisma';
import { ErrorHttp } from '../../middleware/errores';
import { hashDeInvitacion } from '../organizaciones/colaboradores.service';
import { COSTO_BCRYPT, sesionDe } from './auth.service';

// El link de la invitación a organizar (decisión 227). Llega solo por email, así que abrirlo prueba que
// el email es de quien lo abre, como el código del registro (decisión 087).

async function invitacionVigente(codigo: string) {
  const invitacion = await prisma.invitacionColaborador.findUnique({
    where: { codigoHash: hashDeInvitacion(codigo) },
    include: { organizacion: true },
  });
  // Mismo error para una vencida, ya usada, cancelada o inventada.
  if (!invitacion || invitacion.venceEn <= new Date()) throw new ErrorHttp(404, 'INVITACION_INVALIDA');

  const usuario = await prisma.usuario.findUnique({
    where: { email: invitacion.email },
    include: { administra: { select: { id: true } } },
  });
  // Registró su propio circuito después de que lo invitaran.
  if (usuario && usuario.administra.length > 0) throw new ErrorHttp(409, 'ADMINISTRA_OTRO_CIRCUITO');
  return { invitacion, usuario };
}

export async function verInvitacion(codigo: string): Promise<InvitacionRecibida> {
  const { invitacion, usuario } = await invitacionVigente(codigo);
  return {
    organizacion: invitacion.organizacion.nombre,
    email: invitacion.email,
    cuenta: usuario?.passwordHash ? 'con_contrasena' : usuario?.nombre ? 'conocida' : 'nueva',
  };
}

export async function aceptarInvitacion(codigo: string, datos: DatosAceptarInvitacion): Promise<RespuestaRegistro> {
  const { invitacion, usuario } = await invitacionVigente(codigo);
  const { email, organizacion } = invitacion;

  // Con contraseña, pone la suya: el link dura una semana y no tiene que servir para cambiársela.
  if (usuario?.passwordHash && !(await bcrypt.compare(datos.contrasena, usuario.passwordHash))) {
    throw new ErrorHttp(400, 'CONTRASENA_INCORRECTA');
  }
  const { nombre, apellido } = usuario?.nombre ? usuario : { nombre: datos.nombre, apellido: datos.apellido };
  if (!usuario?.nombre && (!nombre || !apellido)) {
    throw new ErrorHttp(400, 'DATOS_INVALIDOS', {
      ...(!nombre && { nombre: 'Escribí tu nombre' }),
      ...(!apellido && { apellido: 'Escribí tu apellido' }),
    });
  }
  const passwordHash = usuario?.passwordHash ?? (await bcrypt.hash(datos.contrasena, COSTO_BCRYPT));

  const cuenta = await prisma.$transaction(async (tx) => {
    // Si se acepta dos veces a la vez, solo una la usa.
    const { count } = await tx.invitacionColaborador.deleteMany({ where: { id: invitacion.id } });
    if (count === 0) throw new ErrorHttp(404, 'INVITACION_INVALIDA');

    const perfil = { nombre: nombre ?? '', apellido: apellido ?? '', passwordHash };
    const guardado = await tx.usuario.upsert({ where: { email }, create: { email, ...perfil }, update: perfil });
    await tx.adminOrganizacion.create({ data: { usuarioId: guardado.id, organizacionId: organizacion.id, rol: RolAdmin.COLABORADOR } });
    return guardado;
  });

  return sesionDe(cuenta, organizacion, RolAdmin.COLABORADOR);
}
