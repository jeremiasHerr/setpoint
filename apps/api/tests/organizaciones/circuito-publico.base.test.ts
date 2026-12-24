import { afterAll, beforeAll, describe, expect, it as base } from 'vitest';

// Contra Postgres: la página pública del circuito (decisión 226) y el slug de una organización nueva. Se
// saltea si no hay DATABASE_URL o la base no responde. Crea sus organizaciones y las borra al terminar.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('la página del circuito, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { circuitoPublico } = await import('../../src/modules/organizaciones/circuito-publico.service');
  const { slugDisponible } = await import('../../src/lib/slug');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const slug = `prueba-circuito-${marca}`;
  const otro = `prueba-otro-${marca}`;

  beforeAll(async () => {
    if (!conectada) return;
    const organizacion = await prisma.organizacion.create({ data: { nombre: 'Circuito de prueba', slug, usaRanking: false } });
    const ajena = await prisma.organizacion.create({ data: { nombre: 'Otro circuito', slug: otro } });
    const organizacionId = organizacion.id;
    const categoria = await prisma.categoria.create({ data: { organizacionId, nombre: 'Tercera', orden: 1 } });
    const suelta = await prisma.categoria.create({ data: { organizacionId, nombre: 'General', orden: 1, suelta: true } });
    const deLaAjena = await prisma.categoria.create({ data: { organizacionId: ajena.id, nombre: 'Primera', orden: 1 } });
    const jugador = (apellido: string) =>
      prisma.jugador.create({
        data: { organizacionId, categoriaId: categoria.id, nombre: 'Ana', apellido, telefono: '2994000000', email: `${apellido}.${marca}@example.com` },
      });
    const [paz, roa] = [await jugador('Paz'), await jugador('Roa')];

    const comun = { organizacionId, categoriaId: categoria.id, cupo: 1, precio: 1000 };
    await prisma.torneo.create({ data: { ...comun, nombre: 'Borrador', estado: 'BORRADOR' } });
    await prisma.torneo.create({ data: { ...comun, nombre: 'Cancelado', estado: 'CANCELADO' } });
    await prisma.torneo.create({
      data: {
        ...comun,
        nombre: 'Lleno',
        estado: 'PUBLICADO',
        cierreInscripcion: new Date('2026-01-01'),
        inscripciones: { create: { jugadorId: paz.id, estado: 'PAGADA' } },
      },
    });
    await prisma.torneo.create({ data: { ...comun, categoriaId: suelta.id, nombre: 'Con lugar', estado: 'PUBLICADO', cierreInscripcion: new Date('2026-02-01') } });
    await prisma.torneo.create({ data: { ...comun, nombre: 'Por sortear', estado: 'INSCRIPCIONES_CERRADAS' } });
    const final = { fase: 'ELIMINATORIA' as const, cuadro: 'CAMPEONATO' as const, ronda: 1, ordenEnRonda: 1, jugadorAId: paz.id, jugadorBId: roa.id };
    // Con la final jugada y sin cerrar, ya terminó (decisión 222).
    await prisma.torneo.create({
      data: { ...comun, nombre: 'Sin cerrar', estado: 'ELIMINATORIAS', partidos: { create: { ...final, estado: 'JUGADA', ganadorId: roa.id, fechaAcordada: new Date('2026-03-01T15:00:00Z') } } },
    });
    await prisma.torneo.create({
      data: { ...comun, nombre: 'Cerrado', estado: 'FINALIZADO', cerradoEn: new Date('2026-04-01T15:00:00Z'), partidos: { create: { ...final, estado: 'WALKOVER', ganadorId: paz.id } } },
    });
    await prisma.torneo.create({ data: { organizacionId: ajena.id, categoriaId: deLaAjena.id, cupo: 1, precio: 0, nombre: 'Ajeno', estado: 'PUBLICADO' } });
  });

  afterAll(async () => {
    if (conectada) {
      const deLaPrueba = { organizacion: { slug: { in: [slug, otro] } } };
      await prisma.torneo.deleteMany({ where: deLaPrueba });
      await prisma.jugador.deleteMany({ where: deLaPrueba });
      await prisma.categoria.deleteMany({ where: deLaPrueba });
      await prisma.organizacion.deleteMany({ where: { slug: { in: [slug, otro] } } });
    }
    await prisma.$disconnect();
  });

  it('muestra cada torneo en su momento, sin los borradores, los cancelados ni los de otro circuito', async () => {
    const circuito = await circuitoPublico(slug);
    expect(circuito.categorias).toEqual(['Tercera']);
    // El que tiene lugar va antes, aunque cierre después.
    expect(circuito.abiertos.map((t) => [t.nombre, t.ocupados])).toEqual([
      ['Con lugar · General', 0],
      ['Lleno · Tercera', 1],
    ]);
    expect(circuito.enJuego).toMatchObject([{ nombre: 'Por sortear · Tercera', momento: 'sorteo' }]);
    expect(circuito.campeones.map((c) => [c.nombre, c.campeon.apellido, c.termino])).toEqual([
      ['Cerrado · Tercera', 'Paz', '2026-04-01'],
      ['Sin cerrar · Tercera', 'Roa', '2026-03-01'],
    ]);
    expect(circuito.primeros).toEqual([]);
  });

  it('no devuelve el teléfono ni el email de ningún jugador', async () => {
    const texto = JSON.stringify(await circuitoPublico(slug));
    expect(texto).not.toContain('2994000000');
    expect(texto).not.toContain('@example.com');
  });

  it('un circuito que no existe es un 404', async () => {
    await expect(circuitoPublico(`no-existe-${marca}`)).rejects.toMatchObject({ message: 'ORGANIZACION_NO_ENCONTRADA' });
  });

  it('un circuito nuevo no se queda con la dirección de una pantalla', async () => {
    const slugs = await prisma.$transaction(async (tx) => [await slugDisponible(tx, 'Inicio'), await slugDisponible(tx, 'Circuito de prueba')]);
    expect(slugs[0]).toMatch(/^inicio-\d+$/);
    expect(slugs[1]).toMatch(/^circuito-de-prueba/);
  });
});
