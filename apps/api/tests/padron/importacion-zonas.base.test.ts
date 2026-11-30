import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it as base } from 'vitest';
import { auditarZonas } from '../../src/modules/padron/importacion/auditar-zonas';
import { grillaDeTrozos } from '../../src/modules/padron/importacion/leer-grilla-zonas';
import { trozosDelPdf } from '../../src/modules/padron/importacion/leer-pdf';
import { armarTorneo } from '../../src/modules/padron/importacion/procesar-zonas';
import { respuestaPerfecta } from './interprete-zonas';

// Contra Postgres: una planilla de zonas se lee y se muestra, pero no se aplica ni se confirma: el
// lote la deja como está y las hojas de ranking del mismo lote siguen como siempre. Las hojas se arman
// ya procesadas, sin llamar a la IA. Crea organizaciones propias y las borra al terminar.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('la importación de planillas de zonas, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { aplicarImportacion, confirmarImportacion, obtenerImportacion } = await import(
    '../../src/modules/padron/importacion/importaciones.service'
  );

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  let admin: number;

  const hojaDeZonas = async () => {
    const grilla = grillaDeTrozos(await trozosDelPdf(readFileSync(join(__dirname, '../fixtures/11-zonas-tercera.pdf'))))!;
    const respuesta = { ...respuestaPerfecta(grilla), edicion: 'Verano 2026', categoria: 'Tercera', etapa: 'Verano', anio: 2026 };
    return { tipo: 'zonas', torneo: armarTorneo(grilla, respuesta, auditarZonas(grilla, respuesta)), error: null, intentos: 1 };
  };

  const hojaDeRanking = {
    categoriaId: null,
    categoriaNueva: 'Segunda',
    etapas: ['Primavera'],
    propuesta: [{ fila: 4, nombre: 'Ana', apellido: 'Ruiz', casilleros: [{ etapa: 'Primavera', anio: 2025, puntos: 50 }], acumulado: null, coincideCon: null, confianza: null }],
    textos: {},
    auditoria: { globales: [], porFila: [] },
    conteos: { existentes: 0, nuevos: 1, dudosos: 0, conProblemas: 0 },
    error: null,
  };

  async function lote(sufijo: string, conRanking: boolean) {
    const slug = `prueba-zonas-${sufijo}-${marca}`;
    const { id: organizacionId } = await prisma.organizacion.create({ data: { nombre: 'Circuito', slug, usaRanking: false } });
    await prisma.adminOrganizacion.create({ data: { organizacionId, usuarioId: admin } });
    await prisma.categoria.create({ data: { organizacionId, nombre: 'Tercera', orden: 0 } });
    const { id } = await prisma.importacionPadron.create({ data: { organizacionId, archivoNombre: '2 archivos', estado: 'PROCESADO' } });
    await prisma.hojaImportacion.createMany({
      data: [
        { importacionId: id, orden: 0, archivoNombre: 'Zonas Verano 2026.pdf', hoja: '', estado: 'PROCESADO', resumen: await hojaDeZonas() },
        ...(conRanking ? [{ importacionId: id, orden: 1, archivoNombre: 'Ranking.xlsx', hoja: 'Segunda', estado: 'PROCESADO' as const, resumen: hojaDeRanking }] : []),
      ],
    });
    return { slug, organizacionId, id };
  }

  beforeAll(async () => {
    if (!conectada) return;
    admin = (await prisma.usuario.create({ data: { email: `admin.${marca}@example.com`, nombre: 'Admin', apellido: '' } })).id;
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.organizacion.deleteMany({ where: { slug: { endsWith: `-${marca}` } } });
    await prisma.usuario.deleteMany({ where: { email: { endsWith: `.${marca}@example.com` } } });
  });

  it('muestra el torneo detectado aparte de las hojas de ranking, sin sumarlo a lo seguro ni a lo que se crea', async () => {
    const { slug, id } = await lote('vista', true);

    const vista = await obtenerImportacion(slug, admin, id);

    expect(vista.hojas.map((h) => h.archivoNombre)).toEqual(['Ranking.xlsx']);
    expect(vista.seguras).toBe(1);
    expect(vista.aRevisar).toBe(0);
    // Lo que se crea es lo del ranking: de la planilla de zonas todavía no se crea nada.
    expect(vista.crea).toEqual({ categorias: ['Segunda'], etapas: ['Primavera'], ranking: true });

    expect(vista.torneos).toHaveLength(1);
    expect(vista.torneos[0]).toMatchObject({
      archivoNombre: 'Zonas Verano 2026.pdf',
      estado: 'PROCESADO',
      error: null,
      edicion: 'Verano 2026',
      categoria: 'Tercera',
      // La categoría ya está en el circuito; el torneo del calendario, no.
      categoriaExiste: true,
      etapa: 'Verano',
      etapaExiste: false,
      cantidadDeZonas: 7,
      jugadores: 28,
      partidos: 42,
      jugados: 42,
      mejoresTerceros: true,
      zonasSeguras: 5,
      zonasARevisar: 2,
    });
    expect(vista.torneos[0].zonas.map((z) => `${z.letra}:${z.estado}`)).toEqual(['A:segura', 'B:segura', 'C:segura', 'D:segura', 'E:segura', 'F:para_revisar', 'G:para_revisar']);
    expect(vista.torneos[0].zonas[0].celdas[0][0]).toBeNull();
  });

  it('confirmar el lote crea lo del ranking y deja la planilla de zonas sin confirmar', async () => {
    const { slug, organizacionId, id } = await lote('mixto', true);

    const resultado = await confirmarImportacion(slug, admin, id, { decisiones: [] });

    expect(resultado).toMatchObject({ creados: 1, movimientosCreados: 1 });
    const estados = await prisma.hojaImportacion.findMany({ where: { importacionId: id }, orderBy: { orden: 'asc' }, select: { estado: true } });
    expect(estados.map((h) => h.estado)).toEqual(['PROCESADO', 'CONFIRMADO']);
    // De la planilla de zonas no sale nada: ni jugadores ni torneos.
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(1);
    expect(await prisma.torneo.count({ where: { organizacionId } })).toBe(0);
  });

  it('un lote con solo planillas de zonas no tiene nada que aplicar ni confirmar: queda como está', async () => {
    const { slug, organizacionId, id } = await lote('solo-zonas', false);

    const aplicada = await aplicarImportacion(slug, admin, id, { categorias: {} });
    expect(aplicada.estado).toBe('PROCESADO');
    expect(aplicada.aplicadaEn).toBeNull();

    const resultado = await confirmarImportacion(slug, admin, id, { decisiones: [] });
    expect(resultado).toEqual({ creados: 0, vinculados: 0, excluidos: 0, movimientosCreados: 0, movimientosSalteados: 0 });

    const despues = await obtenerImportacion(slug, admin, id);
    expect(despues.estado).toBe('PROCESADO');
    expect(despues.confirmadaEn).toBeNull();
    expect(despues.torneos).toHaveLength(1);
    expect(await prisma.categoria.count({ where: { organizacionId } })).toBe(1);
    expect(await prisma.etapa.count({ where: { organizacionId } })).toBe(0);
  });
});
