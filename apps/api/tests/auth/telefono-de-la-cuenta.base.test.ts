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
  const { padronDe } = await import('../../src/modules/jugadores/jugadores.service');
  const { misPartidos, pasarTelefonoAlCircuito } = await import('../../src/modules/jugador/mis-partidos.service');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const email = `telefono.${marca}@example.com`;
  const slug = `telefono-${marca}`;
  const perfil = () => prisma.jugador.findUniqueOrThrow({ where: { id: jugadorId } });
  let organizacionId: number;
  let usuarioId: number;
  let jugadorId: number;

  beforeAll(async () => {
    if (!conectada) return;
    organizacionId = (await prisma.organizacion.create({ data: { nombre: 'Prueba teléfono', slug } })).id;
    // La organización cargó otro número: el del jugador tiene que ganar. El email lo carga después:
    // con el email ya cargado, pedir la cuenta lo vincularía.
    jugadorId = (
      await prisma.jugador.create({ data: { organizacionId, nombre: 'Tomas', apellido: 'Mengon', telefono: '299 000 0000' } })
    ).id;
    usuarioId = (await prisma.usuario.create({ data: { email, nombre: '', apellido: '' } })).id;
  });

  afterAll(async () => {
    if (!conectada) return;
    // Por el slug y el email, que tienen valor aunque la preparación falle: con un id sin valor, Prisma
    // borraría lo de toda la base.
    const deLaPrueba = { organizacion: { slug } };
    await prisma.inscripcion.deleteMany({ where: { torneo: deLaPrueba } });
    await prisma.torneo.deleteMany({ where: deLaPrueba });
    await prisma.jugador.deleteMany({ where: deLaPrueba });
    await prisma.organizacion.deleteMany({ where: { slug } });
    await prisma.usuario.deleteMany({ where: { email } });
  });

  it('sin circuito, queda en la cuenta y vuelve con ella', async () => {
    const cuenta = await guardarTelefonoDeLaCuenta(usuarioId, { telefono: '299 412 3456' });
    expect(cuenta.usuario.telefono).toBe('299 412 3456');
    expect((await prisma.jugador.findUniqueOrThrow({ where: { id: jugadorId } })).telefono).toBe('299 000 0000');
  });

  it('si la organización lo suma por email, el teléfono no pasa y la app pregunta', async () => {
    await prisma.jugador.update({ where: { id: jugadorId }, data: { email } });
    await vincularInvitaciones(usuarioId, email);
    expect(await perfil()).toMatchObject({ usuarioId, telefono: '299 000 0000', pasaTelefono: null });
    expect((await misPartidos(slug, usuarioId)).miTelefono).toMatchObject({
      numero: '299 000 0000',
      sinPasar: { numero: '299 412 3456', respuesta: null },
    });
  });

  it('tampoco si después lo cambia, ni se ve el nombre de su cuenta', async () => {
    await prisma.usuario.update({ where: { id: usuarioId }, data: { nombre: 'Nombre', apellido: 'De La Cuenta' } });
    await guardarTelefonoDeLaCuenta(usuarioId, { telefono: '299 412 9999' });
    expect((await perfil()).telefono).toBe('299 000 0000');
    const fila = (await padronDe(organizacionId)).find((j) => j.id === jugadorId);
    expect(fila?.cuenta).toEqual({ nombre: 'Tomas Mengon', email });
  });

  it('si dice que no, no pasa y no se le vuelve a preguntar', async () => {
    const { miTelefono } = await pasarTelefonoAlCircuito(slug, usuarioId, { pasar: false });
    expect(miTelefono.sinPasar).toEqual({ numero: '299 412 9999', respuesta: false });
    expect((await perfil()).telefono).toBe('299 000 0000');
  });

  it('si dice que sí, pasa y pisa el de la organización', async () => {
    const { miTelefono } = await pasarTelefonoAlCircuito(slug, usuarioId, { pasar: true });
    expect(miTelefono).toMatchObject({ numero: '299 412 9999', sinPasar: null });
    expect((await perfil()).telefono).toBe('299 412 9999');
    expect((await padronDe(organizacionId)).find((j) => j.id === jugadorId)?.cuenta?.nombre).toBe('Nombre De La Cuenta');
  });

  it('si ya lo pasó y lo cambia, cambia también en el perfil', async () => {
    await guardarTelefonoDeLaCuenta(usuarioId, { telefono: '299 555 1234' });
    expect((await prisma.jugador.findUniqueOrThrow({ where: { id: jugadorId } })).telefono).toBe('299 555 1234');
  });

  it('inscribirse en el circuito cuenta como un sí, salvo que ya haya dicho que no', async () => {
    const { confirmarPago } = await import('../../src/modules/pagos/pagos.service');
    const categoria = await prisma.categoria.create({ data: { organizacionId, nombre: 'Tercera', orden: 1 } });
    for (const [respuesta, esperado] of [[false, '299 000 0000'], [null, '299 555 1234']] as const) {
      await prisma.jugador.update({ where: { id: jugadorId }, data: { telefono: '299 000 0000', pasaTelefono: respuesta } });
      const torneo = await prisma.torneo.create({
        data: { organizacionId, categoriaId: categoria.id, nombre: 'Abierto', cupo: 8, estado: 'PUBLICADO', precio: 0 },
      });
      const inscripcion = await prisma.inscripcion.create({
        data: { torneoId: torneo.id, jugadorId, usuarioId, reservaVence: new Date(Date.now() + 60_000) },
      });
      await confirmarPago(inscripcion.id, { medio: 'MERCADOPAGO', monto: 0 });
      expect((await perfil()).telefono).toBe(esperado);
    }
  });
});
