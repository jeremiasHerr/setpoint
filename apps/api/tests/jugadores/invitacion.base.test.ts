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

  base('cuenta su torneo: la zona, con quiénes, el plazo y el link en vivo', () => {
    const invitado = { nombre: 'Tomas', email: 'tomas@mail.com' };
    const { asunto, texto } = textoDeLaInvitacion('Polenta', invitado, [
      {
        nombre: 'Copa Neuquén 2026',
        enVivo: 'https://setpoint.com.ar/c/polenta/torneos/7/en-vivo',
        zona: 'E',
        rivales: ['Marcelo Ledesma', 'Damián Curruhuinca', 'Ricardo Barrera'],
        plazo: new Date('2026-12-21T15:00:00Z'),
      },
    ]);
    expect(asunto).toBe('Te sumaron a Copa Neuquén 2026');
    expect(texto).toContain('Estás en la zona E, con Marcelo Ledesma, Damián Curruhuinca y Ricardo Barrera.');
    expect(texto).toContain('hasta el lunes, 21 de diciembre');
    expect(texto).toContain('https://setpoint.com.ar/c/polenta/torneos/7/en-vivo');
    expect(texto).toContain('tomas@mail.com');
    expect(texto).not.toMatch(/bajá la app|APK/i);
  });

  base('sin torneos en juego, avisa que lo sumaron al circuito', () => {
    const { asunto, texto } = textoDeLaInvitacion('Polenta', { nombre: 'Tomas', email: 'tomas@mail.com' }, []);
    expect(asunto).toBe('Polenta te sumó a Setpoint');
    expect(texto).toContain('Polenta te sumó a su circuito en Setpoint.');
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
    // Por el email: con usuarioId sin valor, porque falló la preparación, Prisma borraría todas las cuentas.
    await prisma.usuario.deleteMany({ where: { email } });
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

  it('si borran su perfil y lo vuelven a cargar con su email, queda vinculado al abrir la app', async () => {
    const { cuentaDe } = await import('../../src/modules/auth/cuenta.service');
    // La organización borra todo y vuelve a cargarlo: el perfil nuevo no tiene cuenta.
    await prisma.jugador.deleteMany({ where: { organizacionId: otraId } });
    const nuevo = await prisma.jugador.create({ data: { organizacionId: otraId, nombre: 'Tomas', apellido: 'Mengon', email } });

    // Sin volver a verificar el código: lo que pide la app al volver al frente.
    const cuenta = await cuentaDe(usuarioId);

    expect((await prisma.jugador.findUniqueOrThrow({ where: { id: nuevo.id } })).usuarioId).toBe(usuarioId);
    expect(cuenta.perfiles.map((p) => p.jugador.id)).toContain(nuevo.id);
  });

  it('una vez vinculado, su email de cuenta tampoco se puede cargar en otro jugador', async () => {
    await prisma.jugador.updateMany({ where: { organizacionId, usuarioId: null }, data: { email: null } });
    await prisma.jugador.update({ where: { id: invitadoId }, data: { email: null } });
    await expect(revisarEmailLibre(organizacionId, email)).rejects.toMatchObject({ codigo: 'EMAIL_EN_OTRO_JUGADOR' });
  });
});
