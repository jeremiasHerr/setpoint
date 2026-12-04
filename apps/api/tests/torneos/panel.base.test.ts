import { afterAll, beforeAll, describe, expect, it as base } from 'vitest';

// Contra Postgres: el panel «El circuito» del inicio (decisión 193). Crea dos organizaciones propias
// y las borra al terminar; se saltea si no hay base.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('el panel del circuito, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { panelDelCircuito, sumarDias } = await import('../../src/modules/torneos/panel.service');
  const { instanteEnArgentina } = await import('../../src/modules/coordinacion/coordinacion');
  const { hoy } = await import('../../src/lib/fechas');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const slug = `prueba-panel-${marca}`;
  const slugAjeno = `prueba-panel-ajeno-${marca}`;
  let admin: number;
  let partidoDeHoy: number;
  let partidoDelCuadro: number;

  beforeAll(async () => {
    if (!conectada) return;
    const { id: organizacionId } = await prisma.organizacion.create({ data: { nombre: 'Circuito de prueba', slug, usaRanking: true } });
    const { id: categoriaId } = await prisma.categoria.create({ data: { organizacionId, nombre: 'Tercera', orden: 1 } });
    const { id: segundaId } = await prisma.categoria.create({ data: { organizacionId, nombre: 'Segunda', orden: 2 } });
    const { id: etapaId } = await prisma.etapa.create({ data: { organizacionId, nombre: 'Primavera', orden: 1 } });
    admin = (await prisma.usuario.create({ data: { email: `admin.${marca}@example.com`, nombre: 'Admin', apellido: '' } })).id;
    await prisma.adminOrganizacion.create({ data: { organizacionId, usuarioId: admin } });

    const jugador = async (apellido: string, extra: Record<string, unknown> = {}) =>
      (await prisma.jugador.create({ data: { organizacionId, categoriaId, nombre: 'Jugador', apellido, ...extra } })).id;
    const cuenta = (await prisma.usuario.create({ data: { email: `vinculado.${marca}@example.com`, nombre: 'V', apellido: 'V' } })).id;
    const [bravo, vera] = [await jugador('Bravo', { usuarioId: cuenta }), await jugador('Vera')];
    await prisma.jugador.create({ data: { organizacionId, nombre: 'Sin', apellido: 'Categoria' } });
    await prisma.jugador.create({ data: { organizacionId, categoriaId, nombre: 'Pendiente', apellido: 'Perfil', estado: 'PENDIENTE' } });
    await prisma.movimientoRanking.createMany({
      data: [
        { organizacionId, jugadorId: vera, categoriaId, etapaId, puntos: 50, motivo: 'RESULTADO_TORNEO' as const },
        { organizacionId, jugadorId: bravo, categoriaId, etapaId, puntos: 25, motivo: 'RESULTADO_TORNEO' as const },
      ],
    });
    void segundaId;

    const torneo = async (org: number, cat: number, nombre: string, estado: 'GRUPOS_EN_CURSO' | 'ELIMINATORIAS') =>
      (await prisma.torneo.create({ data: { organizacionId: org, categoriaId: cat, nombre, cupo: 4, estado, sorteoConfirmado: true } })).id;
    const t = await torneo(organizacionId, categoriaId, 'Copa', 'GRUPOS_EN_CURSO');
    const eliminatorias = await torneo(organizacionId, categoriaId, 'Copa final', 'ELIMINATORIAS');

    const las = (dia: string, hora: string) => instanteEnArgentina(dia, hora);
    const dia = hoy();
    const deZona = { torneoId: t, fase: 'GRUPOS' as const, grupo: 'A', jugadorAId: bravo, jugadorBId: vera };
    // Hoy a las 00:30 (ya pasó, sin resultado): entra. Dentro de 6 días, 23:30: entra. Dentro de 7 días, 00:00: no.
    partidoDeHoy = (await prisma.partido.create({ data: { ...deZona, fechaAcordada: las(dia, '00:30'), estado: 'CONFIRMADA' } })).id;
    await prisma.partido.create({ data: { ...deZona, fechaAcordada: las(sumarDias(dia, 6), '23:30'), estado: 'ANOTADA' } });
    await prisma.partido.create({ data: { ...deZona, fechaAcordada: las(sumarDias(dia, 7), '00:00'), estado: 'ANOTADA' } });
    await prisma.partido.create({ data: { ...deZona, fechaAcordada: las(dia, '10:00'), estado: 'JUGADA', ganadorId: bravo } });
    await prisma.partido.create({ data: { ...deZona, fechaAcordada: las(dia, '11:00'), jugadorBId: null, estado: 'ANOTADA' } });
    // Un cuadro de dos rondas: este está en la 1.
    partidoDelCuadro = (
      await prisma.partido.create({
        data: { torneoId: eliminatorias, fase: 'ELIMINATORIA', cuadro: 'COMPLEMENTARIA', ronda: 1, ordenEnRonda: 1, jugadorAId: bravo, jugadorBId: vera, fechaAcordada: las(sumarDias(dia, 1), '09:00'), estado: 'ANOTADA' },
      })
    ).id;
    await prisma.partido.create({
      data: { torneoId: eliminatorias, fase: 'ELIMINATORIA', cuadro: 'COMPLEMENTARIA', ronda: 2, ordenEnRonda: 1, estado: 'PENDIENTE_COORDINACION' },
    });

    // Otra organización, con un partido de esta semana: no tiene que aparecer.
    const { id: ajena } = await prisma.organizacion.create({ data: { nombre: 'Ajena', slug: slugAjeno } });
    const { id: categoriaAjena } = await prisma.categoria.create({ data: { organizacionId: ajena, nombre: 'Primera', orden: 1 } });
    const j1 = (await prisma.jugador.create({ data: { organizacionId: ajena, categoriaId: categoriaAjena, nombre: 'A', apellido: 'A' } })).id;
    const j2 = (await prisma.jugador.create({ data: { organizacionId: ajena, categoriaId: categoriaAjena, nombre: 'B', apellido: 'B' } })).id;
    const tAjeno = await torneo(ajena, categoriaAjena, 'Ajeno', 'GRUPOS_EN_CURSO');
    await prisma.partido.create({
      data: { torneoId: tAjeno, fase: 'GRUPOS', grupo: 'A', jugadorAId: j1, jugadorBId: j2, fechaAcordada: las(dia, '12:00'), estado: 'ANOTADA' },
    });
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.inscripcion.deleteMany({ where: { torneo: { organizacion: { slug: { in: [slug, slugAjeno] } } } } });
    await prisma.organizacion.deleteMany({ where: { slug: { in: [slug, slugAjeno] } } });
    await prisma.usuario.deleteMany({ where: { email: { endsWith: `.${marca}@example.com` } } });
  });

  it('la semana trae los partidos sin resultado de los próximos 7 días, de esta organización, por fecha', async () => {
    const panel = await panelDelCircuito(slug, admin);
    expect(panel.desde).toBe(hoy());
    expect(panel.semana).toHaveLength(3);
    expect(panel.semana[0]).toMatchObject({ partidoId: partidoDeHoy, torneo: 'Copa · Tercera', grupo: 'A', cuadro: null, ronda: null });
    expect(panel.semana[1]).toMatchObject({ partidoId: partidoDelCuadro, torneo: 'Copa final · Tercera', grupo: null, cuadro: 'complementaria', ronda: { ronda: 1, rondas: 2 } });
    expect(panel.semana.map((p) => p.fechaAcordada)).toEqual([...panel.semana.map((p) => p.fechaAcordada)].sort());
  });

  it('cuenta el padrón sin los perfiles pendientes', async () => {
    const { jugadores } = await panelDelCircuito(slug, admin);
    expect(jugadores).toEqual({ total: 3, conCuenta: 1, sinCategoria: 1 });
  });

  it('el ranking trae una fila por categoría, con el primero o null si nadie tiene puntos', async () => {
    const { ranking } = await panelDelCircuito(slug, admin);
    expect(ranking.map((r) => r.categoria)).toEqual(['Tercera', 'Segunda']);
    expect(ranking[0].primero).toMatchObject({ apellido: 'Vera', puntos: 50 });
    expect(ranking[1].primero).toBeNull();
  });

  it('una organización sin ranking no trae categorías', async () => {
    await prisma.organizacion.update({ where: { slug }, data: { usaRanking: false } });
    expect((await panelDelCircuito(slug, admin)).ranking).toEqual([]);
  });

  it('quien no administra la organización no lo ve', async () => {
    await expect(panelDelCircuito(slugAjeno, admin)).rejects.toBeTruthy();
  });
});
