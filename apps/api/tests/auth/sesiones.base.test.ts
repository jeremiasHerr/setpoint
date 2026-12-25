import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, describe, expect, it as base } from 'vitest';

// Cambiar la contraseña cierra las otras sesiones (decisión 229), contra Postgres: usa la base del docker
// compose (`docker compose up -d db`) y se saltean si no hay DATABASE_URL o la base no responde. Corren
// en orden: cada uno parte de la contraseña que dejó el anterior.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('sesiones de la cuenta, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { cambiarContrasena, ingresar, restablecerContrasena } = await import('../../src/modules/auth/auth.service');
  const { firmarTokenRecuperacion } = await import('../../src/lib/token');
  const { autenticar } = await import('../../src/middleware/autenticar');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const email = `sesiones.${marca}@example.com`;
  let usuarioId: number;
  let organizacionId: number;

  // Qué hace la API con ese token: sigue con el usuario, o responde 401.
  async function conToken(token: string) {
    const respuesta = { estado: 200, locals: {} as { usuarioId?: number } };
    const res = {
      locals: respuesta.locals,
      status: (estado: number) => {
        respuesta.estado = estado;
        return { json: () => {} };
      },
    };
    await autenticar({ headers: { authorization: `Bearer ${token}` } } as Request, res as unknown as Response, () => {});
    return respuesta.estado === 200 ? respuesta.locals.usuarioId : respuesta.estado;
  }

  const entrar = async (contrasena: string) => (await ingresar({ email, contrasena })).token;

  beforeAll(async () => {
    if (!conectada) return;
    usuarioId = (
      await prisma.usuario.create({ data: { email, nombre: 'Marta', apellido: 'Ríos', passwordHash: await bcrypt.hash('la-primera', 4) } })
    ).id;
    organizacionId = (
      await prisma.organizacion.create({
        data: { nombre: 'Prueba sesiones', slug: `sesiones-${marca}`, admins: { create: { usuarioId, rol: 'TITULAR' } } },
      })
    ).id;
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.organizacion.deleteMany({ where: { id: organizacionId } });
    await prisma.usuario.deleteMany({ where: { id: usuarioId } });
  });

  it('al cambiarla, las otras sesiones se cierran y sigue la que la cambió', async () => {
    const [enElClub, enCasa] = [await entrar('la-primera'), await entrar('la-primera')];
    expect(await conToken(enElClub)).toBe(usuarioId);

    const { token } = await cambiarContrasena(usuarioId, { contrasenaActual: 'la-primera', contrasenaNueva: 'la-segunda' });

    expect(await conToken(enElClub)).toBe(401);
    expect(await conToken(enCasa)).toBe(401);
    expect(await conToken(token)).toBe(usuarioId);
    expect(await conToken(await entrar('la-segunda'))).toBe(usuarioId);
  });

  it('con la contraseña actual mal, no se cierra ninguna', async () => {
    const sesion = await entrar('la-segunda');
    await expect(cambiarContrasena(usuarioId, { contrasenaActual: 'otra', contrasenaNueva: 'la-tercera' })).rejects.toThrow();
    expect(await conToken(sesion)).toBe(usuarioId);
  });

  it('al elegir una nueva desde el link del mail, se cierran todas', async () => {
    const sesion = await entrar('la-segunda');
    const { passwordHash } = await prisma.usuario.findUniqueOrThrow({ where: { id: usuarioId } });
    await restablecerContrasena({ token: firmarTokenRecuperacion(usuarioId, passwordHash!), contrasena: 'la-tercera' });
    expect(await conToken(sesion)).toBe(401);
  });

  it('las sesiones abiertas antes de este cambio siguen, hasta que se cambia la contraseña', async () => {
    const deAntes = await prisma.usuario.create({ data: { email: `deantes.${marca}@example.com`, nombre: 'Juan', apellido: 'Paz' } });
    const token = jwt.sign({}, process.env.JWT_SECRET!, { subject: String(deAntes.id), expiresIn: '7d' });
    expect(await conToken(token)).toBe(deAntes.id);
    await prisma.usuario.update({ where: { id: deAntes.id }, data: { versionSesion: 1 } });
    expect(await conToken(token)).toBe(401);

    // Y el de una cuenta que ya no existe tampoco vale.
    await prisma.usuario.delete({ where: { id: deAntes.id } });
    expect(await conToken(token)).toBe(401);
  });
});
