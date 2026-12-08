import { convocatoriaSchema } from '@setpoint/shared';
import { afterAll, beforeAll, describe, expect, it as base } from 'vitest';

// Contra Postgres: con la inscripción cerrada se cambian el nombre y las sedes siempre, y el cuadro
// consuelo y «Completar el Campeonato» hasta que se arman los cuadros; lo demás se ignora
// (decisión 215). Usa la base del docker compose (`docker compose up -d db`) y se saltea si no hay
// DATABASE_URL o la base no responde. Crea una organización propia y la borra al terminar.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('editar el torneo después del cierre, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { editarConvocatoria, obtenerConvocatoria } = await import('../../src/modules/torneos/torneos.service');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const slug = `prueba-editar-${marca}`;
  let adminId: number;
  let organizacionId: number;
  let categoriaId: number;
  let creados = 0;

  async function torneo(estado: 'INSCRIPCIONES_CERRADAS' | 'GRUPOS_EN_CURSO' | 'ELIMINATORIAS' | 'CANCELADO') {
    const nombre = `Otoño ${++creados}`;
    const t = await prisma.torneo.create({
      data: { organizacionId, categoriaId, nombre, edicion: nombre, cupo: 16, precio: 0, estado, cantidadGrupos: 4 },
    });
    return t.id;
  }

  beforeAll(async () => {
    if (!conectada) return;
    adminId = (await prisma.usuario.create({ data: { email: `admin.${marca}@example.com`, nombre: 'Marta', apellido: 'Ríos' } })).id;
    organizacionId = (await prisma.organizacion.create({ data: { nombre: 'Circuito de prueba', slug, usaRanking: false } })).id;
    categoriaId = (await prisma.categoria.create({ data: { organizacionId, nombre: 'Tercera', orden: 1 } })).id;
    await prisma.adminOrganizacion.create({ data: { usuarioId: adminId, organizacionId } });
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.organizacion.deleteMany({ where: { slug } });
    await prisma.usuario.deleteMany({ where: { email: { endsWith: `.${marca}@example.com` } } });
  });

  // Lo que manda la web: la convocatoria entera, con algunos cambios.
  async function editar(id: number, cambios: Record<string, unknown>) {
    const actual = await obtenerConvocatoria(slug, adminId, id);
    return editarConvocatoria(slug, adminId, id, convocatoriaSchema.parse({ ...actual, ...cambios }));
  }

  it('en la fase de zonas cambia el nombre y los cuadros, y deja el resto como estaba', async () => {
    const id = await torneo('GRUPOS_EN_CURSO');
    expect((await obtenerConvocatoria(slug, adminId, id)).queSeEdita).toBe('sin_cuadros');

    const editada = await editar(id, {
      nombre: 'Otoño renombrado',
      tieneComplementaria: false,
      completarCampeonato: true,
      cantidadGrupos: 8,
      precio: 1000,
      plazoGruposDias: 30,
    });

    expect(editada).toMatchObject({
      nombre: 'Otoño renombrado',
      tieneComplementaria: false,
      completarCampeonato: true,
      cantidadGrupos: 4,
      precio: 0,
      plazoGruposDias: 21,
    });
  });

  it('con los cuadros armados cambia el nombre, pero no los cuadros', async () => {
    const id = await torneo('ELIMINATORIAS');
    const editada = await editar(id, { nombre: 'Otoño con cuadros', tieneComplementaria: false });

    expect(editada).toMatchObject({ queSeEdita: 'datos', nombre: 'Otoño con cuadros', tieneComplementaria: true });
  });

  it('un torneo cancelado no se edita', async () => {
    const id = await torneo('CANCELADO');
    await expect(editar(id, { nombre: 'Otro' })).rejects.toMatchObject({ estado: 409, codigo: 'TORNEO_NO_EDITABLE' });
  });
});
