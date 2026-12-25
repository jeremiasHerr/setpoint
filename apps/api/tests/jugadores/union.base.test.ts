import { afterAll, beforeAll, describe, expect, it as base } from 'vitest';

// Unir a un repetido (decisión 187), contra Postgres: usa la base del docker compose
// (`docker compose up -d db`) y se saltea si no hay DATABASE_URL o la base no responde.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('unir jugadores, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { simularUnion, unirJugadores } = await import('../../src/modules/jugadores/jugadores.service');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  let organizacionId: number;
  let otraId: number;
  let adminId: number;
  let cuentaId: number;
  let categoriaId: number;
  let quedaId: number;
  let otroId: number;
  let deOtraId: number;

  beforeAll(async () => {
    if (!conectada) return;
    organizacionId = (await prisma.organizacion.create({ data: { nombre: 'Prueba unión', slug: `union-${marca}` } })).id;
    otraId = (await prisma.organizacion.create({ data: { nombre: 'Otra', slug: `union-otra-${marca}` } })).id;
    adminId = (await prisma.usuario.create({ data: { email: `admin.${marca}@example.com`, nombre: 'A', apellido: 'B' } })).id;
    cuentaId = (await prisma.usuario.create({ data: { email: `cuenta.${marca}@example.com`, nombre: 'M', apellido: 'L' } })).id;
    await prisma.adminOrganizacion.create({ data: { usuarioId: adminId, organizacionId, rol: 'TITULAR' } });
    categoriaId = (await prisma.categoria.create({ data: { organizacionId, nombre: 'Segunda', orden: 1 } })).id;
    quedaId = (await prisma.jugador.create({ data: { organizacionId, categoriaId, nombre: 'Marcelo', apellido: 'Luconi' } })).id;
    otroId = (
      await prisma.jugador.create({
        data: { organizacionId, categoriaId, nombre: 'Marcelo', apellido: 'Lucconi', telefono: '299 111', usuarioId: cuentaId, vinculadoPor: 'INVITACION', vinculadoEn: new Date() },
      })
    ).id;
    deOtraId = (await prisma.jugador.create({ data: { organizacionId: otraId, nombre: 'Marcelo', apellido: 'Lucconi' } })).id;
    await prisma.movimientoRanking.create({ data: { organizacionId, jugadorId: otroId, categoriaId, puntos: 50, motivo: 'IMPORTACION_INICIAL' } });
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.jugador.deleteMany({ where: { organizacionId: { in: [organizacionId, otraId] } } });
    await prisma.organizacion.deleteMany({ where: { id: { in: [organizacionId, otraId] } } });
    await prisma.usuario.deleteMany({ where: { id: { in: [adminId, cuentaId] } } });
  });

  it('simula sin escribir', async () => {
    const simulacion = await simularUnion(`union-${marca}`, adminId, quedaId, otroId);
    expect(simulacion).toMatchObject({ movimientos: 1, pasaLaCuenta: true, impedimentos: [] });
    expect(await prisma.jugador.count({ where: { id: otroId } })).toBe(1);
  });

  it('no une con un jugador de otra organización', async () => {
    await expect(simularUnion(`union-${marca}`, adminId, quedaId, deOtraId)).rejects.toMatchObject({ codigo: 'JUGADOR_NO_ENCONTRADO' });
  });

  it('pasa los puntos, la cuenta y el teléfono, toma el nombre del otro y lo borra', async () => {
    await unirJugadores(`union-${marca}`, adminId, quedaId, { otroId, nombreDe: 'otro' });

    expect(await prisma.jugador.count({ where: { id: otroId } })).toBe(0);
    expect(await prisma.jugador.findUniqueOrThrow({ where: { id: quedaId } })).toMatchObject({
      apellido: 'Lucconi',
      usuarioId: cuentaId,
      telefono: '299 111',
      vinculadoPor: 'INVITACION',
    });
    expect(await prisma.movimientoRanking.count({ where: { jugadorId: quedaId, puntos: 50 } })).toBe(1);
  });
});
