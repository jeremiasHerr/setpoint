import * as XLSX from 'xlsx';
import { afterAll, beforeAll, beforeEach, describe, expect, it as base, vi } from 'vitest';
import type { FilaPlanilla } from '../../src/modules/padron/importacion/leer-planilla';

// Contra Postgres: la misma planilla en dos archivos se lee una sola vez, y "Leerla igual" la lee después
// (decisión 167). La IA está mockeada: se arma la respuesta con las filas de la hoja, y la auditoría es
// la de verdad. Crea organizaciones propias y las borra al terminar.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

const { procesarHoja } = vi.hoisted(() => ({ procesarHoja: vi.fn() }));
vi.mock('../../src/modules/padron/importacion/procesar-planilla', async (original) => ({
  ...(await original<typeof import('../../src/modules/padron/importacion/procesar-planilla')>()),
  procesarHoja,
}));

describe.skipIf(!process.env.DATABASE_URL)('los archivos repetidos en la importación, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { auditar } = await import('../../src/modules/padron/importacion/auditar');
  const { crearImportacion, leerHojaSalteada, obtenerImportacion, confirmarImportacion } = await import(
    '../../src/modules/padron/importacion/importaciones.service'
  );

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  let admin: number;
  let contador = 0;

  // La IA de mentira: una fila por cada renglón con un nombre y dos números, "Apellido, Nombre" o "Nombre Apellido".
  procesarHoja.mockImplementation(async ({ filas }: { filas: FilaPlanilla[] }) => {
    const jugadores = filas.flatMap((f) => {
      const texto = f.celdas.find((c): c is string => typeof c === 'string' && !/^\d+$/.test(c));
      const numeros = f.celdas.filter((c): c is number => typeof c === 'number');
      if (!texto || numeros.length < 2) return [];
      const [apellido, nombre] = texto.includes(',') ? texto.split(',').map((p) => p.trim()) : [texto.split(' ').slice(1).join(' '), texto.split(' ')[0]];
      return [{
        fila: f.fila, nombre, apellido, acumulado: null, coincideCon: null, confianza: null,
        casilleros: [{ etapa: 'Primavera', anio: 2025, puntos: numeros[0] }, { etapa: 'Verano', anio: 2026, puntos: numeros[1] }],
      }];
    });
    const respuesta = { esPlanillaDeJugadores: true, motivo: null, categoria: 'Tercera', etapas: ['Primavera', 'Verano'], jugadores };
    return { ok: true, respuesta, auditoria: auditar(respuesta, filas, []), crudos: ['{}'], modelo: 'prueba', versionPrompt: 'prueba', tokens: { entrada: 1, salida: 1 }, intentos: 1 };
  });

  const JUGADORES = [['Martin', 'Sanhueza', 10, 15], ['Diego', 'Antileo', 15, 10], ['Juan', 'Maffei', 0, 100], ['Lucas', 'Painemil', 25, 50], ['Pablo', 'Quiroga', 10, 10], ['Mario', 'Huenchu', 15, 0]] as const;
  // El mismo ranking en un Excel ("Nombre Apellido") y en un CSV ("APELLIDO, Nombre").
  const excel = () => {
    const hoja = XLSX.utils.aoa_to_sheet([['Ranking Tercera'], ['Jugador', 'Prim', 'Ver'], ...JUGADORES.map(([n, a, p, v]) => [`${n} ${a}`, p, v])]);
    const libro = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(libro, hoja, 'Tercera');
    return XLSX.write(libro, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  };
  const csv = () => Buffer.from(['Ranking Tercera,,', 'Jugador,Prim,Ver', ...JUGADORES.map(([n, a, p, v]) => `"${a.toUpperCase()}, ${n}",${p},${v}`)].join('\n'));
  const archivos = () => [
    { nombre: 'ranking.xlsx', contenido: excel() },
    { nombre: 'ranking-exportado.csv', contenido: csv() },
  ];

  async function circuito(conCircuito: boolean) {
    const slug = `prueba-repetidos-${++contador}-${marca}`;
    const { id } = await prisma.organizacion.create({ data: { nombre: 'Circuito', slug, usaRanking: conCircuito } });
    await prisma.adminOrganizacion.create({ data: { organizacionId: id, usuarioId: admin, rol: 'TITULAR' } });
    // Con la categoría y los torneos del calendario ya creados, lo seguro se importa sin preguntar.
    if (conCircuito) {
      await prisma.categoria.create({ data: { organizacionId: id, nombre: 'Tercera', orden: 0 } });
      await prisma.etapa.createMany({ data: [{ organizacionId: id, nombre: 'Primavera', orden: 0 }, { organizacionId: id, nombre: 'Verano', orden: 1 }] });
    }
    return { slug, organizacionId: id };
  }

  beforeAll(async () => {
    if (!conectada) return;
    admin = (await prisma.usuario.create({ data: { email: `admin.${marca}@example.com`, nombre: 'Admin', apellido: '' } })).id;
  });

  beforeEach(() => {
    procesarHoja.mockClear();
  });

  afterAll(async () => {
    if (!conectada) return;
    await prisma.organizacion.deleteMany({ where: { slug: { endsWith: `-${marca}` } } });
    await prisma.usuario.deleteMany({ where: { email: { endsWith: `.${marca}@example.com` } } });
  });

  it('lee una sola vez la misma planilla en dos formatos y deja la segunda salteada, con sus filas', async () => {
    const { slug, organizacionId } = await circuito(true);
    const vista = await crearImportacion(slug, admin, archivos(), null);

    expect(procesarHoja).toHaveBeenCalledTimes(1);
    expect(vista.hojas.map((h) => `${h.archivoNombre} ${h.estado}`)).toEqual(['ranking.xlsx CONFIRMADO', 'ranking-exportado.csv PENDIENTE']);
    expect(vista.hojas[0].igualA).toBeNull();
    expect(vista.hojas[1].igualA).toEqual({ archivoNombre: 'ranking.xlsx', hoja: 'Tercera' });
    // Sin la revisión llena de conflictos: se importaron los 6, una vez, y no queda nada por revisar.
    expect(vista.hojas[0].problemas).toEqual([]);
    expect(vista.aRevisar).toBe(0);
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(6);

    const guardada = await prisma.hojaImportacion.findFirstOrThrow({ where: { importacionId: vista.id, orden: 1 } });
    const resumen = guardada.resumen as { filasLeidas: unknown[]; igualA: unknown };
    expect(resumen.filasLeidas).toHaveLength(8);
    expect(resumen.igualA).toEqual({ archivoNombre: 'ranking.xlsx', hoja: 'Tercera' });
    expect(guardada.respuestaCruda).toBeNull();
  });

  it('"Leerla igual" la procesa con las filas guardadas y la manda a revisión junto con la otra', async () => {
    // Sin la categoría en el circuito: hay que confirmar antes de importar, y nada se aplicó.
    const { slug, organizacionId } = await circuito(false);
    const subida = await crearImportacion(slug, admin, archivos(), null);
    expect(procesarHoja).toHaveBeenCalledTimes(1);
    expect(subida.hojas[1].estado).toBe('PENDIENTE');
    expect(subida.aplicadaEn).toBeNull();

    const vista = await leerHojaSalteada(slug, admin, subida.id, subida.hojas[1].id);

    expect(procesarHoja).toHaveBeenCalledTimes(2);
    expect(vista.hojas.map((h) => h.estado)).toEqual(['PROCESADO', 'PROCESADO']);
    expect(vista.hojas[1].igualA).toBeNull();
    expect(vista.hojas[1].propuesta).toHaveLength(6);
    // Los 6 están en las dos hojas de Tercera: el control entre hojas los manda a revisión en las dos.
    expect(vista.hojas[0].propuesta.every((f) => f.revisar?.includes('aparece dos veces'))).toBe(true);
    expect(vista.hojas[1].propuesta.every((f) => f.revisar?.includes('aparece dos veces'))).toBe(true);
    expect(vista.aRevisar).toBe(12);
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(0);
  });

  it('"Leerla igual" en una importación ya aplicada no repite lo importado', async () => {
    const { slug, organizacionId } = await circuito(true);
    // Un jugador del padrón con el apellido de una fila: esa va a revisión y la importación queda abierta.
    const { id: categoriaId } = await prisma.categoria.findFirstOrThrow({ where: { organizacionId, nombre: 'Tercera' } });
    await prisma.jugador.create({ data: { organizacionId, categoriaId, nombre: 'Otro', apellido: 'Huenchu' } });
    const subida = await crearImportacion(slug, admin, archivos(), null);
    expect(subida.estado).toBe('PROCESADO');
    expect(subida.aplicadaEn).not.toBeNull();
    expect(subida.hojas[0].propuesta.filter((f) => f.aplicada)).toHaveLength(5);
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(6);

    const vista = await leerHojaSalteada(slug, admin, subida.id, subida.hojas[1].id);

    expect(procesarHoja).toHaveBeenCalledTimes(2);
    // Lo ya aplicado de la primera sigue aplicado; la segunda entera va a revisión, sin crear a nadie dos veces.
    expect(vista.hojas[0].propuesta.filter((f) => f.aplicada)).toHaveLength(5);
    expect(vista.hojas[1].propuesta.every((f) => !f.aplicada && f.revisar !== null)).toBe(true);
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(6);
    expect((await obtenerImportacion(slug, admin, subida.id)).hojas[1].estado).toBe('PROCESADO');
  });

  it('después de confirmar, "Leerla igual" da 409 y no llama a la IA', async () => {
    const { slug } = await circuito(true);
    const subida = await crearImportacion(slug, admin, archivos(), null);
    // Todo era seguro: la importación se confirmó sola.
    expect(subida.estado).toBe('CONFIRMADO');
    await expect(leerHojaSalteada(slug, admin, subida.id, subida.hojas[1].id)).rejects.toMatchObject({ estado: 409, codigo: 'IMPORTACION_NO_PENDIENTE' });
    expect(procesarHoja).toHaveBeenCalledTimes(1);
  });

  it('confirmando a mano también da 409, y una hoja que no se salteó no se puede leer igual', async () => {
    const { slug } = await circuito(false);
    const subida = await crearImportacion(slug, admin, archivos(), null);
    await expect(leerHojaSalteada(slug, admin, subida.id, subida.hojas[0].id)).rejects.toMatchObject({ estado: 409, codigo: 'HOJA_NO_SALTEADA' });
    await expect(leerHojaSalteada(slug, admin, subida.id, 999_999_999)).rejects.toMatchObject({ estado: 404, codigo: 'HOJA_NO_ENCONTRADA' });

    await confirmarImportacion(slug, admin, subida.id, { decisiones: [] });
    await expect(leerHojaSalteada(slug, admin, subida.id, subida.hojas[1].id)).rejects.toMatchObject({ estado: 409, codigo: 'IMPORTACION_NO_PENDIENTE' });
  });
});
