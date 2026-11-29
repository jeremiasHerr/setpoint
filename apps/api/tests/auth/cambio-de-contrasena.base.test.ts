import bcrypt from 'bcryptjs';
import { afterAll, beforeAll, describe, expect, it as base } from 'vitest';
import { cambiarContrasenaSchema } from '@setpoint/shared';

// Cambiar la contraseña con la sesión iniciada (decisión 162). Los casos del servicio van contra
// Postgres: usa la base del docker compose (`docker compose up -d db`) y se saltean si no hay
// DATABASE_URL o la base no responde. Corren en orden: cada uno parte de la contraseña que dejó el anterior.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe('schema del cambio de contraseña', () => {
  base('pide la contraseña actual', () => {
    expect(cambiarContrasenaSchema.safeParse({ contrasenaActual: '', contrasenaNueva: 'bien-larga' }).success).toBe(false);
  });

  base('pide una contraseña nueva de al menos 8 caracteres', () => {
    expect(cambiarContrasenaSchema.safeParse({ contrasenaActual: 'x', contrasenaNueva: 'corta' }).success).toBe(false);
    expect(cambiarContrasenaSchema.safeParse({ contrasenaActual: 'x', contrasenaNueva: 'bien-larga' }).success).toBe(true);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('cambio de contraseña, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { cambiarContrasena } = await import('../../src/modules/auth/auth.service');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  let adminId: number;
  let jugadorId: number;

  const hashActual = async () => (await prisma.usuario.findUniqueOrThrow({ where: { id: adminId } })).passwordHash!;

  beforeAll(async () => {
    if (!conectada) return;
    adminId = (
      await prisma.usuario.create({
        data: {
          email: `cambio.${marca}@example.com`,
          nombre: 'Marta',
          apellido: 'Ríos',
          passwordHash: await bcrypt.hash('la-de-siempre', 4),
        },
      })
    ).id;
    jugadorId = (await prisma.usuario.create({ data: { email: `jugador.${marca}@example.com`, nombre: 'Juan', apellido: 'Paz' } })).id;
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.usuario.deleteMany({ where: { id: { in: [adminId, jugadorId] } } });
  });

  it('con la contraseña actual incorrecta no cambia nada', async () => {
    const antes = await hashActual();
    await expect(cambiarContrasena(adminId, { contrasenaActual: 'otra', contrasenaNueva: 'la-nueva-1' })).rejects.toMatchObject({
      codigo: 'CONTRASENA_INCORRECTA',
    });
    expect(await hashActual()).toBe(antes);
  });

  it('con la actual correcta guarda la nueva, y la vieja deja de servir', async () => {
    await cambiarContrasena(adminId, { contrasenaActual: 'la-de-siempre', contrasenaNueva: 'la-nueva-1' });
    const hash = await hashActual();
    expect(await bcrypt.compare('la-nueva-1', hash)).toBe(true);
    expect(await bcrypt.compare('la-de-siempre', hash)).toBe(false);
  });

  it('un jugador, que entra con código, no tiene contraseña que cambiar', async () => {
    await expect(cambiarContrasena(jugadorId, { contrasenaActual: 'x', contrasenaNueva: 'la-nueva-1' })).rejects.toMatchObject({
      codigo: 'SIN_CONTRASENA',
    });
  });
});
