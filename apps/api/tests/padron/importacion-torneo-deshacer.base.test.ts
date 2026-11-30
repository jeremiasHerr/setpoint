import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it as base } from 'vitest';
import { auditarZonas } from '../../src/modules/padron/importacion/auditar-zonas';
import { grillaDeTrozos } from '../../src/modules/padron/importacion/leer-grilla-zonas';
import { trozosDelPdf } from '../../src/modules/padron/importacion/leer-pdf';
import { armarTorneo, type TorneoLeido } from '../../src/modules/padron/importacion/procesar-zonas';
import { respuestaPerfecta } from './interprete-zonas';

// Contra Postgres: deshacer una importación también borra los torneos que creó, si no tuvieron actividad
// después (decisión 165), y después los jugadores. Crea organizaciones propias y las borra al terminar.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('deshacer la importación de un torneo en curso, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { confirmarImportacion, deshacerImportacion } = await import('../../src/modules/padron/importacion/importaciones.service');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  let admin: number;

  async function torneoDeTercera(): Promise<TorneoLeido> {
    const carpeta = join(__dirname, '../fixtures');
    const grilla = grillaDeTrozos(await trozosDelPdf(readFileSync(join(carpeta, '11-zonas-tercera.pdf'))))!;
    const esperado = JSON.parse(readFileSync(join(carpeta, '11-zonas-tercera.esperado.json'), 'utf-8'));
    const perfecta = respuestaPerfecta(grilla);
    const respuesta = {
      ...perfecta,
      edicion: 'Verano 2026',
      categoria: 'Tercera',
      etapa: 'Verano',
      anio: 2026,
      zonas: perfecta.zonas.map((z, i) => ({
        ...z,
        jugadores: z.jugadores.map((j, k) => ({ ...j, nombre: esperado.zonas[i].jugadores[k].nombre, apellido: esperado.zonas[i].jugadores[k].apellido })),
      })),
    };
    return armarTorneo(grilla, respuesta, auditarZonas(grilla, respuesta));
  }

  // Una organización con la importación de la planilla de Tercera ya confirmada, y un jugador del padrón
  // que la planilla vincula.
  async function importada(sufijo: string) {
    const slug = `prueba-deshacer-${sufijo}-${marca}`;
    const { id: organizacionId } = await prisma.organizacion.create({ data: { nombre: 'Circuito', slug } });
    await prisma.adminOrganizacion.create({ data: { organizacionId, usuarioId: admin } });
    const { id: categoriaId } = await prisma.categoria.create({ data: { organizacionId, nombre: 'Tercera', orden: 0 } });
    const ibanez = await prisma.jugador.create({ data: { organizacionId, categoriaId, nombre: 'Matías', apellido: 'Ibáñez' } });
    const { id } = await prisma.importacionPadron.create({ data: { organizacionId, archivoNombre: 'Zonas Verano 2026.pdf', estado: 'PROCESADO' } });
    const resumen = { tipo: 'zonas', torneo: await torneoDeTercera(), error: null, intentos: 1 };
    await prisma.hojaImportacion.create({
      data: { importacionId: id, orden: 0, archivoNombre: 'Zonas Verano 2026.pdf', hoja: '', estado: 'PROCESADO', resumen: resumen as object },
    });
    await confirmarImportacion(slug, admin, id, { decisiones: [] });
    const torneo = await prisma.torneo.findFirstOrThrow({ where: { organizacionId } });
    return { slug, organizacionId, id, ibanez, torneo };
  }

  // Lo que pasa después de la importación se mide contra cuándo se confirmó: se adelanta la confirmación
  // para no esperar el margen.
  const confirmadaHaceUnMinuto = (id: number) =>
    prisma.importacionPadron.update({ where: { id }, data: { confirmadaEn: new Date(Date.now() - 60_000) } });

  beforeAll(async () => {
    if (!conectada) return;
    admin = (await prisma.usuario.create({ data: { email: `admin.${marca}@example.com`, nombre: 'Admin', apellido: '' } })).id;
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.torneo.deleteMany({ where: { organizacion: { slug: { endsWith: `-${marca}` } } } });
    await prisma.organizacion.deleteMany({ where: { slug: { endsWith: `-${marca}` } } });
    await prisma.usuario.deleteMany({ where: { email: { endsWith: `.${marca}@example.com` } } });
  });

  it('sin actividad, borra el torneo y los jugadores nuevos, y el del padrón queda', async () => {
    const { slug, organizacionId, id, ibanez, torneo } = await importada('sin-actividad');

    const resultado = await deshacerImportacion(slug, admin, id);

    expect(resultado).toEqual({
      movimientosBorrados: 0,
      torneosBorrados: [{ id: torneo.id, nombre: 'Verano 2026', categoria: 'Tercera' }],
      torneosQueQuedan: [],
      jugadoresBorrados: 27,
      jugadoresQueQuedan: 0,
    });
    expect(await prisma.torneo.count({ where: { organizacionId } })).toBe(0);
    expect(await prisma.partido.count({ where: { torneoId: torneo.id } })).toBe(0);
    expect(await prisma.inscripcion.count({ where: { torneoId: torneo.id } })).toBe(0);
    // El jugador que ya estaba en el padrón no es de la importación: nunca se borra.
    expect((await prisma.jugador.findMany({ where: { organizacionId } })).map((j) => j.id)).toEqual([ibanez.id]);
  });

  it('con un resultado cargado después de la importación, el torneo queda con su motivo y sus jugadores también', async () => {
    const { slug, organizacionId, id, torneo } = await importada('resultado');
    await confirmadaHaceUnMinuto(id);
    const partido = await prisma.partido.findFirstOrThrow({ where: { torneoId: torneo.id } });
    await prisma.partido.update({ where: { id: partido.id }, data: { observaciones: 'Lo corrigió la organización' } });

    const resultado = await deshacerImportacion(slug, admin, id);

    expect(resultado.torneosBorrados).toEqual([]);
    expect(resultado.torneosQueQuedan).toEqual([
      { id: torneo.id, nombre: 'Verano 2026', categoria: 'Tercera', motivo: 'ya tiene resultados cargados después de la importación' },
    ]);
    expect(resultado).toMatchObject({ jugadoresBorrados: 0, jugadoresQueQuedan: 27 });
    expect(await prisma.torneo.count({ where: { organizacionId } })).toBe(1);
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(28);
  });

  it('con una fecha coordinada, el torneo queda', async () => {
    const { slug, id, torneo } = await importada('fecha');
    const partido = await prisma.partido.findFirstOrThrow({ where: { torneoId: torneo.id } });
    await prisma.partido.update({ where: { id: partido.id }, data: { fechaAcordada: new Date('2099-01-10T20:00:00Z'), anotadaPorId: admin } });

    const resultado = await deshacerImportacion(slug, admin, id);

    expect(resultado.torneosBorrados).toEqual([]);
    expect(resultado.torneosQueQuedan).toMatchObject([{ id: torneo.id, motivo: 'ya tiene fechas coordinadas' }]);
    expect(resultado.jugadoresBorrados).toBe(0);
  });

  it('con las zonas cerradas, el torneo queda', async () => {
    const { slug, organizacionId, id, torneo } = await importada('zonas-cerradas');
    await prisma.torneo.update({ where: { id: torneo.id }, data: { gruposCerrados: true } });

    const resultado = await deshacerImportacion(slug, admin, id);

    expect(resultado.torneosQueQuedan).toMatchObject([{ id: torneo.id, motivo: 'ya se cerraron las zonas' }]);
    expect(resultado).toMatchObject({ torneosBorrados: [], jugadoresBorrados: 0, jugadoresQueQuedan: 27 });
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(28);
  });

  it('con un pago real, el torneo queda', async () => {
    const { slug, id, torneo } = await importada('pago');
    const inscripcion = await prisma.inscripcion.findFirstOrThrow({ where: { torneoId: torneo.id }, include: { pago: true } });
    await prisma.pago.update({ where: { id: inscripcion.pago!.id }, data: { medio: 'MERCADOPAGO', monto: 45000 } });

    const resultado = await deshacerImportacion(slug, admin, id);

    expect(resultado.torneosQueQuedan).toMatchObject([{ id: torneo.id, motivo: 'ya tiene pagos reales' }]);
  });
});
