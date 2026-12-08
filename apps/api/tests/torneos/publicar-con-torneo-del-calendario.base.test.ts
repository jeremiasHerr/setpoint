import { afterAll, beforeAll, describe, expect, it as base } from 'vitest';

// Contra Postgres: con ranking, un torneo del circuito se publica solo si suma a un torneo del
// calendario o si se eligió que no sume; el suelto y el de un circuito sin ranking, sin él
// (decisiones 207 y 216). Usa la base del docker compose (`docker compose up -d db`) y se saltea
// si no hay DATABASE_URL o la base no responde. Crea organizaciones propias y las borra al terminar.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('publicar con el torneo del calendario, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { publicarConvocatoria } = await import('../../src/modules/torneos/torneos.service');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const conRanking = `prueba-etapa-${marca}`;
  const sinRanking = `prueba-sin-ranking-${marca}`;
  let adminId: number;
  const ids: Record<string, { organizacionId: number; categoriaId: number; sueltaId: number; etapaId: number }> = {};

  let creados = 0;
  const fechas = () => ({ cierreInscripcion: new Date(Date.now() + 7 * 86_400_000), fechaInicio: new Date(Date.now() + 14 * 86_400_000) });

  async function borrador(slug: string, { suelto = false, conEtapa = false, noSuma = false } = {}) {
    const o = ids[slug];
    const torneo = await prisma.torneo.create({
      data: {
        organizacionId: o.organizacionId,
        categoriaId: suelto ? o.sueltaId : o.categoriaId,
        etapaId: conEtapa ? o.etapaId : null,
        sumaAlRanking: !noSuma,
        nombre: 'Torneo de prueba',
        edicion: `Torneo de prueba ${++creados}`,
        cupo: 8,
        precio: 0,
        estado: 'BORRADOR',
        ...fechas(),
      },
    });
    return torneo.id;
  }

  beforeAll(async () => {
    if (!conectada) return;
    adminId = (await prisma.usuario.create({ data: { email: `admin.${marca}@example.com`, nombre: 'Marta', apellido: 'Ríos' } })).id;
    for (const [slug, usaRanking] of [
      [conRanking, true],
      [sinRanking, false],
    ] as const) {
      const organizacionId = (await prisma.organizacion.create({ data: { nombre: 'Circuito de prueba', slug, usaRanking } })).id;
      const categoriaId = (await prisma.categoria.create({ data: { organizacionId, nombre: 'Tercera', orden: 1 } })).id;
      const sueltaId = (await prisma.categoria.create({ data: { organizacionId, nombre: 'General', orden: 2, suelta: true } })).id;
      const etapaId = (await prisma.etapa.create({ data: { organizacionId, nombre: 'Verano', orden: 1 } })).id;
      await prisma.adminOrganizacion.create({ data: { usuarioId: adminId, organizacionId } });
      ids[slug] = { organizacionId, categoriaId, sueltaId, etapaId };
    }
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.organizacion.deleteMany({ where: { slug: { in: [conRanking, sinRanking] } } });
    await prisma.usuario.deleteMany({ where: { email: { endsWith: `.${marca}@example.com` } } });
  });

  it('con ranking, el torneo del circuito sin torneo del calendario no se publica', async () => {
    const id = await borrador(conRanking);
    await expect(publicarConvocatoria(conRanking, adminId, id)).rejects.toMatchObject({
      estado: 400,
      codigo: 'DATOS_INCOMPLETOS',
      campos: { etapa: 'Elegí a qué torneo del calendario suma' },
    });
    expect((await prisma.torneo.findUniqueOrThrow({ where: { id } })).estado).toBe('BORRADOR');
  });

  it('con el torneo del calendario elegido, se publica', async () => {
    const id = await borrador(conRanking, { conEtapa: true });
    await publicarConvocatoria(conRanking, adminId, id);
    expect((await prisma.torneo.findUniqueOrThrow({ where: { id } })).estado).toBe('PUBLICADO');
  });

  it('con ranking, el del circuito que se eligió que no sume se publica sin torneo del calendario', async () => {
    const id = await borrador(conRanking, { noSuma: true });
    await publicarConvocatoria(conRanking, adminId, id);
    const torneo = await prisma.torneo.findUniqueOrThrow({ where: { id } });
    expect(torneo).toMatchObject({ estado: 'PUBLICADO', etapaId: null, sumaAlRanking: false });
  });

  it('el suelto se publica sin torneo del calendario', async () => {
    const id = await borrador(conRanking, { suelto: true });
    await publicarConvocatoria(conRanking, adminId, id);
    expect((await prisma.torneo.findUniqueOrThrow({ where: { id } })).estado).toBe('PUBLICADO');
  });

  it('sin ranking, el torneo del circuito se publica sin torneo del calendario', async () => {
    const id = await borrador(sinRanking);
    await publicarConvocatoria(sinRanking, adminId, id);
    expect((await prisma.torneo.findUniqueOrThrow({ where: { id } })).estado).toBe('PUBLICADO');
  });
});
