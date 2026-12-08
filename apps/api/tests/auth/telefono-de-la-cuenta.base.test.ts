import { afterAll, beforeAll, describe, expect, it as base, vi } from 'vitest';
import { telefonoDeLaCuentaSchema } from '@setpoint/shared';

// El teléfono que carga el jugador en la app (decisión 177): queda en la cuenta y, al vincularse,
// pasa al perfil y pisa el de la organización. Contra Postgres: usa la base del docker compose y se
// saltea si no hay DATABASE_URL o la base no responde. Corren en orden.

vi.mock('../../src/lib/correo', () => ({ enviarCorreo: vi.fn(async () => {}) }));

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe('schema del teléfono de la cuenta', () => {
  base('acepta un número con +, espacios y guiones, y pide al menos 8 dígitos', () => {
    expect(telefonoDeLaCuentaSchema.parse({ telefono: ' +54 299 412-3456 ' })).toEqual({ telefono: '+54 299 412-3456' });
    expect(telefonoDeLaCuentaSchema.safeParse({ telefono: '' }).success).toBe(false);
    expect(telefonoDeLaCuentaSchema.safeParse({ telefono: '4123' }).success).toBe(false);
    expect(telefonoDeLaCuentaSchema.safeParse({ telefono: 'mi celu' }).success).toBe(false);
  });
});

describe.skipIf(!process.env.DATABASE_URL)('teléfono de la cuenta, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { guardarTelefonoDeLaCuenta } = await import('../../src/modules/auth/cuenta.service');
  const { vincularInvitaciones } = await import('../../src/modules/jugadores/invitacion');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const email = `telefono.${marca}@example.com`;
  let organizacionId: number;
  let usuarioId: number;
  let jugadorId: number;

  beforeAll(async () => {
    if (!conectada) return;
    organizacionId = (await prisma.organizacion.create({ data: { nombre: 'Prueba teléfono', slug: `telefono-${marca}` } })).id;
    // La organización cargó otro número: el del jugador tiene que ganar. El email lo carga después:
    // con el email ya cargado, pedir la cuenta lo vincularía.
    jugadorId = (
      await prisma.jugador.create({ data: { organizacionId, nombre: 'Tomas', apellido: 'Mengon', telefono: '299 000 0000' } })
    ).id;
    usuarioId = (await prisma.usuario.create({ data: { email, nombre: '', apellido: '' } })).id;
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.jugador.deleteMany({ where: { organizacionId } });
    await prisma.organizacion.deleteMany({ where: { id: organizacionId } });
    await prisma.usuario.deleteMany({ where: { id: usuarioId } });
  });

  it('sin circuito, queda en la cuenta y vuelve con ella', async () => {
    const cuenta = await guardarTelefonoDeLaCuenta(usuarioId, { telefono: '299 412 3456' });
    expect(cuenta.usuario.telefono).toBe('299 412 3456');
    expect((await prisma.jugador.findUniqueOrThrow({ where: { id: jugadorId } })).telefono).toBe('299 000 0000');
  });

  it('al vincularse, pasa al perfil y pisa el de la organización', async () => {
    await prisma.jugador.update({ where: { id: jugadorId }, data: { email } });
    await vincularInvitaciones(usuarioId, email);
    expect(await prisma.jugador.findUniqueOrThrow({ where: { id: jugadorId } })).toMatchObject({ usuarioId, telefono: '299 412 3456' });
  });

  it('si lo cambia con el perfil ya vinculado, cambia también en el perfil', async () => {
    await guardarTelefonoDeLaCuenta(usuarioId, { telefono: '299 555 1234' });
    expect((await prisma.jugador.findUniqueOrThrow({ where: { id: jugadorId } })).telefono).toBe('299 555 1234');
  });
});
