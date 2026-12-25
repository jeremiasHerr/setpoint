import { afterAll, beforeAll, describe, expect, it as base } from 'vitest';

// Contra Postgres: lo que suma la página en vivo cuando el torneo termina (decisión 222). Usa la
// del docker compose (`docker compose up -d db`) y se saltea si no hay DATABASE_URL o la base no
// responde. Crea una organización propia y la borra al terminar.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('el torneo terminado en la página pública, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  // Con DATABASE_URL pero la base apagada, también se saltea.
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { torneoEnVivo } = await import('../../src/modules/competencia/en-vivo.service');
  const { cerrarTorneo } = await import('../../src/modules/competencia/cierre.service');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const slug = `prueba-terminado-${marca}`;
  let admin: number;
  let categoriaId: number;
  let primeroId: number;
  let segundoId: number;
  let finalId: number;
  let bravo: number;
  let vera: number;

  beforeAll(async () => {
    if (!conectada) return;
    const { id: organizacionId } = await prisma.organizacion.create({
      data: { nombre: 'Circuito de prueba', slug, usaRanking: true },
    });
    categoriaId = (await prisma.categoria.create({ data: { organizacionId, nombre: 'Tercera', orden: 1 } })).id;
    const etapa = async (nombre: string, orden: number) => (await prisma.etapa.create({ data: { organizacionId, nombre, orden } })).id;
    const [primavera, verano] = [await etapa('Primavera', 1), await etapa('Verano', 2)];
    await prisma.puntajeInstancia.createMany({
      data: [
        { organizacionId, instancia: 'CAMPEON', puntos: 100 },
        { organizacionId, instancia: 'FINALISTA', puntos: 60 },
      ],
    });
    admin = (await prisma.usuario.create({ data: { email: `admin.${marca}@example.com`, nombre: 'Admin', apellido: '' } })).id;
    await prisma.adminOrganizacion.create({ data: { organizacionId, usuarioId: admin } });

    const jugador = async (apellido: string) =>
      (
        await prisma.jugador.create({
          data: { organizacionId, categoriaId, nombre: 'Jugador', apellido, telefono: '2991234567', email: `${apellido}.${marca}@example.com` },
        })
      ).id;
    [bravo, vera] = [await jugador('Bravo'), await jugador('Vera')];

    const torneo = async (nombre: string, etapaId: number) =>
      (
        await prisma.torneo.create({
          data: {
            organizacionId,
            categoriaId,
            etapaId,
            nombre,
            cupo: 4,
            estado: 'ELIMINATORIAS',
            sorteoConfirmado: true,
            gruposCerrados: true,
            inscripciones: {
              create: [bravo, vera].map((jugadorId, i) => ({ jugadorId, estado: 'PAGADA' as const, grupo: 'A', posicionSiembra: i + 1 })),
            },
            partidos: {
              create: { fase: 'ELIMINATORIA', cuadro: 'CAMPEONATO', ronda: 1, ordenEnRonda: 1, jugadorAId: bravo, jugadorBId: vera },
            },
          },
          include: { partidos: true },
        })
      );
    const primero = await torneo('Primavera 26', primavera);
    [primeroId, finalId] = [primero.id, primero.partidos[0].id];
    const segundo = await torneo('Verano 27', verano);
    segundoId = segundo.id;
    await prisma.partido.update({ where: { id: segundo.partidos[0].id }, data: { ganadorId: bravo, estado: 'JUGADA' } });
  });

  afterAll(async () => {
    if (!conectada) return;
    // Las inscripciones primero: apuntan a los jugadores, que se borran con la organización.
    await prisma.inscripcion.deleteMany({ where: { torneo: { organizacion: { slug } } } });
    await prisma.organizacion.deleteMany({ where: { slug } });
    await prisma.usuario.deleteMany({ where: { email: { endsWith: `.${marca}@example.com` } } });
  });

  const terminado = async (torneoId: number) => (await torneoEnVivo(slug, torneoId)).terminado;

  it('con la final por jugar todavía no terminó, pero ya dice su categoría', async () => {
    const torneo = await torneoEnVivo(slug, primeroId);
    expect(torneo.terminado).toBeNull();
    expect(torneo.categoria).toEqual({ id: categoriaId, nombre: 'Tercera' });
  });

  it('con las finales jugadas termina sin esperar el cierre', async () => {
    await prisma.partido.update({ where: { id: finalId }, data: { ganadorId: vera, estado: 'JUGADA' } });
    expect(await terminado(primeroId)).toMatchObject({ cerrado: false, cerradoEn: null, ranking: { caso: 'sin_cerrar' } });
  });

  it('al cerrar, trae el ranking con el puesto de antes', async () => {
    await cerrarTorneo(slug, admin, primeroId);
    const dato = (await terminado(primeroId))!;
    expect(dato.cerrado).toBe(true);
    expect(dato.cerradoEn).not.toBeNull();
    expect(dato.ranking!.caso).toBe('con_cambios');
    expect(dato.ranking!.filas.map((f) => [f.apellido, f.puesto, f.puntos, f.puestoAntes])).toEqual([
      ['Vera', 1, 100, 1],
      ['Bravo', 2, 60, 1],
    ]);
  });

  it('cuando se cierra otro después, es el de hoy', async () => {
    await cerrarTorneo(slug, admin, segundoId);
    expect((await terminado(primeroId))!.ranking).toMatchObject({ caso: 'de_hoy', huboOtrosDespues: true });
    expect((await terminado(segundoId))!.ranking!.caso).toBe('con_cambios');
  });

  it('un torneo en borrador no existe para quien mira de afuera', async () => {
    const { cuadrosPublicos } = await import('../../src/modules/competencia/cuadros.service');
    const { organizacionId } = await prisma.torneo.findUniqueOrThrow({ where: { id: primeroId } });
    const { id } = await prisma.torneo.create({ data: { organizacionId, categoriaId, nombre: 'Sin publicar', cupo: 8 } });
    await expect(torneoEnVivo(slug, id)).rejects.toMatchObject({ estado: 404 });
    await expect(cuadrosPublicos(slug, id)).rejects.toMatchObject({ estado: 404 });
    // Publicado y sin sortear, sí: la página dice que todavía no hay zonas.
    await prisma.torneo.update({ where: { id }, data: { estado: 'PUBLICADO' } });
    await expect(torneoEnVivo(slug, id)).rejects.toMatchObject({ codigo: 'ZONAS_NO_GENERADAS' });
    await expect(cuadrosPublicos(slug, id)).rejects.toMatchObject({ codigo: 'CUADROS_NO_GENERADOS' });
  });

  it('la respuesta no tiene teléfono ni email', async () => {
    const respuesta = JSON.stringify(await torneoEnVivo(slug, primeroId));
    expect(respuesta).not.toContain('2991234567');
    expect(respuesta).not.toContain('@example.com');
    expect(respuesta).not.toMatch(/telefono|email/i);
  });
});
