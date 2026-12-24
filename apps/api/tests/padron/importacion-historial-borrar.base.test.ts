import { afterAll, beforeAll, describe, expect, it as base } from 'vitest';

// Contra Postgres: del historial de importaciones se borran solo las que no dejaron nada en el circuito
// (decisión 203). Las importaciones se arman a mano, en cada estado, sin llamar a la IA. Crea una
// organización propia y la borra al terminar.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('borrar importaciones del historial, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { borrarImportacion, limpiarImportaciones, listarImportaciones } = await import(
    '../../src/modules/padron/importacion/importaciones.service'
  );

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const slug = `prueba-borrar-importaciones-${marca}`;
  let admin: number;
  let organizacionId: number;

  const ahora = new Date();
  async function importacion(nombre: string, datos: { estado: 'PROCESADO' | 'CONFIRMADO' | 'DESCARTADO' | 'ERROR'; aplicadaEn?: Date; confirmadaEn?: Date; deshechaEn?: Date }) {
    const { id } = await prisma.importacionPadron.create({
      data: { organizacionId, archivoNombre: nombre, resumen: {}, ...datos },
    });
    return id;
  }

  beforeAll(async () => {
    if (!conectada) return;
    admin = (await prisma.usuario.create({ data: { email: `admin.${marca}@example.com`, nombre: 'Admin', apellido: '' } })).id;
    organizacionId = (await prisma.organizacion.create({ data: { nombre: 'Circuito', slug, usaRanking: true } })).id;
    await prisma.adminOrganizacion.create({ data: { organizacionId, usuarioId: admin, rol: 'TITULAR' } });
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.organizacion.deleteMany({ where: { slug } });
    await prisma.usuario.deleteMany({ where: { email: `admin.${marca}@example.com` } });
  });

  it('borra una sin efecto, y no una confirmada ni una aplicada', async () => {
    const enRevision = await importacion('en-revision.xlsx', { estado: 'PROCESADO' });
    const confirmada = await importacion('confirmada.xlsx', { estado: 'CONFIRMADO', aplicadaEn: ahora, confirmadaEn: ahora });
    const aplicada = await importacion('aplicada.xlsx', { estado: 'PROCESADO', aplicadaEn: ahora });

    await borrarImportacion(slug, admin, enRevision);
    await expect(borrarImportacion(slug, admin, confirmada)).rejects.toMatchObject({ estado: 409, codigo: 'IMPORTACION_CON_EFECTO' });
    await expect(borrarImportacion(slug, admin, aplicada)).rejects.toMatchObject({ estado: 409, codigo: 'IMPORTACION_CON_EFECTO' });

    const quedan = (await listarImportaciones(slug, admin)).map((i) => i.archivoNombre).sort();
    expect(quedan).toEqual(['aplicada.xlsx', 'confirmada.xlsx']);
  });

  it('limpiar borra las descartadas, con error, deshechas y en revisión, y deja las que se pueden deshacer', async () => {
    await importacion('descartada.xlsx', { estado: 'DESCARTADO' });
    await importacion('con-error.xlsx', { estado: 'ERROR' });
    await importacion('deshecha.xlsx', { estado: 'CONFIRMADO', aplicadaEn: ahora, confirmadaEn: ahora, deshechaEn: ahora });
    await importacion('otra-en-revision.xlsx', { estado: 'PROCESADO' });

    expect(await limpiarImportaciones(slug, admin)).toEqual({ borradas: 4 });
    const quedan = (await listarImportaciones(slug, admin)).map((i) => i.archivoNombre).sort();
    expect(quedan).toEqual(['aplicada.xlsx', 'confirmada.xlsx']);
  });

  it('no borra la importación de otra organización', async () => {
    const otra = await prisma.organizacion.create({ data: { nombre: 'Otro', slug: `${slug}-otra` } });
    const ajena = await prisma.importacionPadron.create({
      data: { organizacionId: otra.id, archivoNombre: 'ajena.xlsx', resumen: {}, estado: 'ERROR' },
    });
    await expect(borrarImportacion(slug, admin, ajena.id)).rejects.toMatchObject({ estado: 404 });
    expect(await prisma.importacionPadron.count({ where: { id: ajena.id } })).toBe(1);
    await prisma.organizacion.delete({ where: { id: otra.id } });
  });
});
