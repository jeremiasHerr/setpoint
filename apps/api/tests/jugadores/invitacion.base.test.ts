import { afterAll, beforeAll, describe, expect, it as base, vi } from 'vitest';
import { crearJugadorSchema, editarJugadorSchema } from '@setpoint/shared';

// La invitación a la app (decisión 174). El texto y los schemas van sin base; la vinculación y el
// email repetido, contra Postgres: usa la base del docker compose (`docker compose up -d db`) y se
// saltean si no hay DATABASE_URL o la base no responde. Corren en orden.

vi.mock('../../src/lib/correo', () => ({ enviarCorreo: vi.fn(async () => {}) }));

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe('schema y texto de la invitación', async () => {
  const { textoDeLaInvitacion } = await import('../../src/modules/jugadores/invitacion');

  base('guarda el email en minúscula y acepta vacío', () => {
    expect(editarJugadorSchema.parse({ email: '  Tomas@Mail.COM ' })).toEqual({ email: 'tomas@mail.com' });
    expect(crearJugadorSchema.parse({ nombre: 'Tomas', apellido: 'Mengon', categoria: null }).email).toBe('');
    expect(editarJugadorSchema.safeParse({ email: 'no-es-un-email' }).success).toBe(false);
  });

  base('lleva el link de la app si está, y si no, que se lo pida a la organización', () => {
    const invitado = { nombre: 'Tomas', email: 'tomas@mail.com' };
    expect(textoDeLaInvitacion('Polenta', invitado, 'https://ejemplo.app/setpoint.apk').texto).toContain(
      'https://ejemplo.app/setpoint.apk',
    );
    const sinLink = textoDeLaInvitacion('Polenta', invitado, null);
    expect(sinLink.asunto).toBe('Polenta te invitó a Setpoint');
    expect(sinLink.texto).toContain('Pedile a Polenta el link');
    expect(sinLink.texto).toContain('tomas@mail.com');
  });
});

describe.skipIf(!process.env.DATABASE_URL)('invitación a la app, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { vincularInvitaciones, revisarEmailLibre } = await import('../../src/modules/jugadores/invitacion');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const email = `invitado.${marca}@example.com`;
  let organizacionId: number;
  let otraId: number;
  let usuarioId: number;
  let invitadoId: number;

  beforeAll(async () => {
    if (!conectada) return;
    organizacionId = (await prisma.organizacion.create({ data: { nombre: 'Prueba invitación', slug: `invitacion-${marca}` } })).id;
    otraId = (await prisma.organizacion.create({ data: { nombre: 'Otra', slug: `invitacion-otra-${marca}` } })).id;
    invitadoId = (await prisma.jugador.create({ data: { organizacionId, nombre: 'Tomas', apellido: 'Mengon', email } })).id;
    usuarioId = (await prisma.usuario.create({ data: { email, nombre: '', apellido: '' } })).id;
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.jugador.deleteMany({ where: { organizacionId: { in: [organizacionId, otraId] } } });
    await prisma.organizacion.deleteMany({ where: { id: { in: [organizacionId, otraId] } } });
    await prisma.usuario.deleteMany({ where: { id: usuarioId } });
  });

  it('otro jugador del padrón no puede tener el mismo email', async () => {
    await expect(revisarEmailLibre(organizacionId, email)).rejects.toMatchObject({ codigo: 'EMAIL_EN_OTRO_JUGADOR' });
    // El propio jugador sí, y en otra organización también.
    await expect(revisarEmailLibre(organizacionId, email, invitadoId)).resolves.toBeUndefined();
    await expect(revisarEmailLibre(otraId, email)).resolves.toBeUndefined();
  });

  it('al entrar con ese email, el perfil queda vinculado por invitación', async () => {
    await vincularInvitaciones(usuarioId, email);
    const jugador = await prisma.jugador.findUniqueOrThrow({ where: { id: invitadoId } });
    expect(jugador.usuarioId).toBe(usuarioId);
    expect(jugador.vinculadoPor).toBe('INVITACION');
    expect(jugador.vinculadoEn).not.toBeNull();
    // La cuenta nueva toma el nombre del perfil.
    expect(await prisma.usuario.findUniqueOrThrow({ where: { id: usuarioId } })).toMatchObject({ nombre: 'Tomas', apellido: 'Mengon' });
  });

  it('no le da un segundo perfil en una organización donde ya tiene uno', async () => {
    const segundo = await prisma.jugador.create({ data: { organizacionId, nombre: 'Tomás', apellido: 'Mengón', email } });
    // En otra organización, el mismo email sí se vincula.
    const enOtra = await prisma.jugador.create({ data: { organizacionId: otraId, nombre: 'Tomas', apellido: 'Mengon', email } });

    await vincularInvitaciones(usuarioId, email);

    expect((await prisma.jugador.findUniqueOrThrow({ where: { id: segundo.id } })).usuarioId).toBeNull();
    expect((await prisma.jugador.findUniqueOrThrow({ where: { id: enOtra.id } })).usuarioId).toBe(usuarioId);
  });

  it('una vez vinculado, su email de cuenta tampoco se puede cargar en otro jugador', async () => {
    await prisma.jugador.updateMany({ where: { organizacionId, usuarioId: null }, data: { email: null } });
    await prisma.jugador.update({ where: { id: invitadoId }, data: { email: null } });
    await expect(revisarEmailLibre(organizacionId, email)).rejects.toMatchObject({ codigo: 'EMAIL_EN_OTRO_JUGADOR' });
  });
});
