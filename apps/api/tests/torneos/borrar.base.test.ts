import { afterAll, beforeAll, describe, expect, it as base } from 'vitest';

// Contra Postgres: borrar un torneo desde su tarjeta del inicio (decisión 189). Se borra en borrador
// o con la inscripción abierta, sin pagos, sin partidos y sin puntos. Usa la base del docker compose
// (`docker compose up -d db`) y se saltea si no hay DATABASE_URL o la base no responde. Crea una
// organización propia y la borra al terminar.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('borrar un torneo, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { borrarTorneo, listarConvocatorias } = await import('../../src/modules/torneos/torneos.service');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const slug = `prueba-borrar-${marca}`;
  let organizacionId: number;
  let categoriaId: number;
  let otraCategoriaId: number;
  let admin: number;
  let jugadores: number[];

  beforeAll(async () => {
    if (!conectada) return;
    ({ id: organizacionId } = await prisma.organizacion.create({ data: { nombre: 'Circuito de prueba', slug } }));
    ({ id: categoriaId } = await prisma.categoria.create({ data: { organizacionId, nombre: 'Tercera', orden: 1 } }));
    ({ id: otraCategoriaId } = await prisma.categoria.create({ data: { organizacionId, nombre: 'Segunda', orden: 2 } }));
    admin = (await prisma.usuario.create({ data: { email: `admin.${marca}@example.com`, nombre: 'Admin', apellido: '' } })).id;
    await prisma.adminOrganizacion.create({ data: { organizacionId, usuarioId: admin } });
    jugadores = await Promise.all(
      ['Bravo', 'Vera'].map(async (apellido) => (await prisma.jugador.create({ data: { organizacionId, categoriaId, nombre: 'Jugador', apellido } })).id),
    );
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.inscripcion.deleteMany({ where: { torneo: { organizacion: { slug } } } });
    await prisma.organizacion.deleteMany({ where: { slug } });
    await prisma.usuario.deleteMany({ where: { email: { endsWith: `.${marca}@example.com` } } });
  });

  // Una convocatoria con dos categorías, como las que arma Nuevo torneo.
  const convocatoria = async (edicion: string, estado: 'BORRADOR' | 'PUBLICADO') => {
    const crear = (categoria: number) =>
      prisma.torneo.create({ data: { organizacionId, categoriaId: categoria, nombre: edicion, edicion, cupo: 8, estado } });
    return [(await crear(categoriaId)).id, (await crear(otraCategoriaId)).id];
  };
  const existe = async (id: number) => (await prisma.torneo.count({ where: { id } })) === 1;
  const delListado = async (id: number) => (await listarConvocatorias(slug, admin)).flatMap((c) => c.torneos).find((t) => t.id === id)!;

  it('un borrador se borra entero, con todas sus categorías', async () => {
    const [primero, segundo] = await convocatoria(`Borrador ${marca}`, 'BORRADOR');
    expect(await delListado(primero)).toMatchObject({ sePuedeBorrar: true, esperando: 0 });

    await borrarTorneo(slug, admin, primero);

    expect(await existe(primero)).toBe(false);
    expect(await existe(segundo)).toBe(false);
  });

  it('con la inscripción abierta se borra solo esa categoría, con sus reservas sin pagar', async () => {
    const [tercera, segunda] = await convocatoria(`Abierto ${marca}`, 'PUBLICADO');
    await prisma.inscripcion.createMany({
      data: [
        { torneoId: tercera, jugadorId: jugadores[0], estado: 'PENDIENTE_PAGO' },
        { torneoId: tercera, jugadorId: jugadores[1], estado: 'EN_LISTA_ESPERA' },
      ],
    });
    expect(await delListado(tercera)).toMatchObject({ sePuedeBorrar: true, esperando: 2 });

    await borrarTorneo(slug, admin, tercera);

    expect(await existe(tercera)).toBe(false);
    expect(await existe(segunda)).toBe(true);
    expect(await prisma.inscripcion.count({ where: { torneoId: tercera } })).toBe(0);
  });

  it('con un pago, aunque esté pendiente, no se borra', async () => {
    const [tercera] = await convocatoria(`Con pago ${marca}`, 'PUBLICADO');
    // Quien fue al checkout: MercadoPago todavía puede acreditarlo.
    await prisma.inscripcion.create({
      data: { torneoId: tercera, jugadorId: jugadores[0], estado: 'PENDIENTE_PAGO', pago: { create: { monto: 45000, mpPreferenceId: 'pref' } } },
    });
    expect(await delListado(tercera)).toMatchObject({ sePuedeBorrar: false });

    await expect(borrarTorneo(slug, admin, tercera)).rejects.toMatchObject({ estado: 409, codigo: 'TORNEO_NO_BORRABLE' });
    expect(await existe(tercera)).toBe(true);
  });

  it('con un partido, o ya sorteado, no se borra', async () => {
    const [conPartido] = await convocatoria(`Con partido ${marca}`, 'PUBLICADO');
    await prisma.partido.create({ data: { torneoId: conPartido, fase: 'GRUPOS', grupo: 'A', jugadorAId: jugadores[0], jugadorBId: jugadores[1] } });
    const sorteado = (await prisma.torneo.create({ data: { organizacionId, categoriaId, nombre: `Sorteado ${marca}`, cupo: 8, estado: 'ZONAS_GENERADAS' } })).id;

    for (const id of [conPartido, sorteado]) {
      expect(await delListado(id)).toMatchObject({ sePuedeBorrar: false });
      await expect(borrarTorneo(slug, admin, id)).rejects.toMatchObject({ estado: 409 });
      expect(await existe(id)).toBe(true);
    }
  });

  it('el torneo de otra organización no se encuentra', async () => {
    const ajena = await prisma.organizacion.create({ data: { nombre: 'Otro circuito', slug: `${slug}-otra` } });
    const { id: cat } = await prisma.categoria.create({ data: { organizacionId: ajena.id, nombre: 'Tercera', orden: 1 } });
    const { id } = await prisma.torneo.create({ data: { organizacionId: ajena.id, categoriaId: cat, nombre: 'Ajeno', cupo: 8 } });
    try {
      await expect(borrarTorneo(slug, admin, id)).rejects.toMatchObject({ estado: 404 });
      expect(await existe(id)).toBe(true);
    } finally {
      await prisma.organizacion.delete({ where: { id: ajena.id } });
    }
  });
});
