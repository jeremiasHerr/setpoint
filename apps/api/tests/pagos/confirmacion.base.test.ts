import { afterAll, beforeAll, describe, expect, it as base, vi } from 'vitest';
import * as mercadopago from '../../src/lib/mercadopago';

// Contra Postgres: la idempotencia del webhook depende del bloqueo de la fila, así que se prueba con
// la base. Usa la del docker compose (`docker compose up -d db`) y se saltea si no hay DATABASE_URL o
// la base no responde. Crea una organización propia y la borra al terminar.

vi.mock('../../src/lib/correo', () => ({ enviarCorreo: vi.fn(async () => {}) }));
vi.mock('../../src/lib/mercadopago', async (original) => ({ ...(await original<typeof mercadopago>()), consultarPago: vi.fn() }));
vi.mock('../../src/modules/mercadopago/cuenta.service', () => ({ tokenDeLaOrganizacion: async () => 'token-de-prueba' }));

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('confirmación del pago, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { confirmarPago, procesarNotificacion } = await import('../../src/modules/pagos/pagos.service');
  const { enviarCorreo } = await import('../../src/lib/correo');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const slug = `prueba-pago-${marca}`;
  let inscripcionId: number;

  beforeAll(async () => {
    if (!conectada) return;
    const organizacion = await prisma.organizacion.create({ data: { nombre: 'Circuito de prueba', slug } });
    const categoria = await prisma.categoria.create({ data: { organizacionId: organizacion.id, nombre: 'Tercera', orden: 1 } });
    const torneo = await prisma.torneo.create({
      data: { organizacionId: organizacion.id, categoriaId: categoria.id, nombre: 'Abierto de prueba', cupo: 8, estado: 'PUBLICADO', precio: 30000 },
    });
    const usuario = await prisma.usuario.create({ data: { email: `pagador.${marca}@example.com`, nombre: 'Ana', apellido: 'Gómez' } });
    const jugador = await prisma.jugador.create({
      data: { organizacionId: organizacion.id, categoriaId: categoria.id, nombre: 'Ana', apellido: 'Gómez', usuarioId: usuario.id },
    });
    inscripcionId = (
      await prisma.inscripcion.create({
        data: { torneoId: torneo.id, jugadorId: jugador.id, usuarioId: usuario.id, reservaVence: new Date(Date.now() + 15 * 60_000) },
      })
    ).id;
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.inscripcion.deleteMany({ where: { torneo: { organizacion: { slug } } } });
    await prisma.organizacion.deleteMany({ where: { slug } });
    await prisma.usuario.deleteMany({ where: { email: { endsWith: `.${marca}@example.com` } } });
  });

  it('dos avisos del mismo pago a la vez mandan un solo comprobante', async () => {
    const pago = { medio: 'MERCADOPAGO' as const, monto: 30000, mpPaymentId: `prueba-${marca}` };
    await Promise.all([confirmarPago(inscripcionId, pago), confirmarPago(inscripcionId, pago)]);
    // Un aviso que llega después, cuando ya estaba pagada, tampoco manda otro.
    await confirmarPago(inscripcionId, pago);

    expect(enviarCorreo).toHaveBeenCalledTimes(1);
    expect(await prisma.pago.count({ where: { inscripcionId } })).toBe(1);
    expect((await prisma.inscripcion.findUniqueOrThrow({ where: { id: inscripcionId } })).estado).toBe('PAGADA');
  });

  // Siguen a la prueba de arriba: la inscripción arranca pagada con `prueba-${marca}`.
  const estado = async () => (await prisma.inscripcion.findUniqueOrThrow({ where: { id: inscripcionId } })).estado;

  it('un aviso que llega después de la baja no vuelve a inscribir', async () => {
    vi.mocked(enviarCorreo).mockClear();
    await prisma.inscripcion.update({ where: { id: inscripcionId }, data: { estado: 'CANCELADA', resueltaEn: new Date() } });

    await confirmarPago(inscripcionId, { medio: 'MERCADOPAGO', monto: 30000, mpPaymentId: `prueba-${marca}` });
    expect(await estado()).toBe('CANCELADA');

    // Con la devolución hecha, tampoco. Y un segundo pago de la misma reserva no la revive.
    await prisma.pago.update({ where: { inscripcionId }, data: { estado: 'DEVUELTO', devueltoEn: new Date() } });
    await confirmarPago(inscripcionId, { medio: 'MERCADOPAGO', monto: 30000, mpPaymentId: `prueba-${marca}` });
    await confirmarPago(inscripcionId, { medio: 'MERCADOPAGO', monto: 30000, mpPaymentId: `doble-${marca}` });
    expect(await estado()).toBe('CANCELADA');
    expect(enviarCorreo).not.toHaveBeenCalled();
  });

  it('quien se dio de baja y vuelve a reservar se confirma con el pago nuevo, no con el viejo', async () => {
    vi.mocked(enviarCorreo).mockClear();
    // Lo que dejan la reserva nueva y abrir el checkout.
    await prisma.inscripcion.update({
      where: { id: inscripcionId },
      data: { estado: 'PENDIENTE_PAGO', resueltaEn: null, reservaVence: new Date(Date.now() + 15 * 60_000) },
    });
    await prisma.pago.update({ where: { inscripcionId }, data: { estado: 'PENDIENTE' } });

    await confirmarPago(inscripcionId, { medio: 'MERCADOPAGO', monto: 30000, mpPaymentId: `prueba-${marca}` });
    expect(await estado()).toBe('PENDIENTE_PAGO');

    await confirmarPago(inscripcionId, { medio: 'MERCADOPAGO', monto: 30000, mpPaymentId: `nuevo-${marca}` });
    expect(await estado()).toBe('PAGADA');
    expect(enviarCorreo).toHaveBeenCalledTimes(1);
    // El pago nuevo no hereda la devolución del anterior: si se da de baja otra vez, falta hacerla.
    expect((await prisma.pago.findUniqueOrThrow({ where: { inscripcionId } })).devueltoEn).toBeNull();
  });

  describe('el pago que avisa Mercado Pago', () => {
    const consultarPago = vi.mocked(mercadopago.consultarPago);
    let organizacionId: number;

    const avisar = async (pago: Partial<Awaited<ReturnType<typeof mercadopago.consultarPago>>>) => {
      consultarPago.mockResolvedValue({
        id: `aviso-${marca}`,
        status: 'approved',
        external_reference: String(inscripcionId),
        transaction_amount: 30000,
        currency_id: 'ARS',
        ...pago,
      });
      await procesarNotificacion('1', organizacionId);
      return estado();
    };

    beforeAll(async () => {
      if (!conectada) return;
      organizacionId = (await prisma.organizacion.findUniqueOrThrow({ where: { slug } })).id;
    });

    it('sin un checkout abierto desde Setpoint, no confirma', async () => {
      await prisma.pago.deleteMany({ where: { inscripcionId } });
      await prisma.inscripcion.update({ where: { id: inscripcionId }, data: { estado: 'PENDIENTE_PAGO' } });
      expect(await avisar({})).toBe('PENDIENTE_PAGO');
    });

    it('por menos plata, o en otra moneda, tampoco', async () => {
      await prisma.pago.create({ data: { inscripcionId, monto: 30000, mpPreferenceId: 'p' } });
      expect(await avisar({ transaction_amount: 10 })).toBe('PENDIENTE_PAGO');
      expect(await avisar({ currency_id: 'CLP' })).toBe('PENDIENTE_PAGO');
      expect(await prisma.pago.findUniqueOrThrow({ where: { inscripcionId } })).toMatchObject({ estado: 'PENDIENTE' });
    });

    it('por el importe del checkout, sí', async () => {
      expect(await avisar({})).toBe('PAGADA');
    });
  });

  it('no se vuelve a anotar mientras falta devolverle lo que pagó', async () => {
    const { reservar } = await import('../../src/modules/inscripcion/inscripcion.service');
    const { torneoId, jugadorId, usuarioId } = await prisma.inscripcion.findUniqueOrThrow({ where: { id: inscripcionId } });
    await prisma.inscripcion.update({ where: { id: inscripcionId }, data: { estado: 'CANCELADA', resueltaEn: new Date() } });
    await prisma.pago.update({ where: { inscripcionId }, data: { requiereDevolucion: true } });
    await expect(reservar(slug, torneoId, usuarioId!, { jugadorId })).rejects.toMatchObject({ codigo: 'DEVOLUCION_PENDIENTE' });

    await prisma.pago.update({ where: { inscripcionId }, data: { estado: 'DEVUELTO', devueltoEn: new Date() } });
    expect(await reservar(slug, torneoId, usuarioId!, { jugadorId })).toMatchObject({ inscripcionId });
  });
});
