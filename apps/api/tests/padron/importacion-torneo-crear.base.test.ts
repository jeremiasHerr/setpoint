import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { TorneoDetectado } from '@setpoint/shared';
import { afterAll, afterEach, beforeAll, describe, expect, it as base, vi } from 'vitest';
import { auditarZonas } from '../../src/modules/padron/importacion/auditar-zonas';
import { grillaDeTrozos } from '../../src/modules/padron/importacion/leer-grilla-zonas';
import { trozosDelPdf } from '../../src/modules/padron/importacion/leer-pdf';
import { armarTorneo, type TorneoLeido } from '../../src/modules/padron/importacion/procesar-zonas';
import * as resultados from '../../src/modules/competencia/resultados.service';
import { respuestaPerfecta } from './interprete-zonas';

// Contra Postgres: al confirmar la importación, la planilla de zonas de un torneo en curso crea el torneo
// entero en la misma transacción que el resto del lote: inscripciones, zonas como sorteo confirmado,
// partidos y resultados. Las hojas se arman ya procesadas, sin llamar a la IA. Crea organizaciones
// propias y las borra al terminar.

try {
  process.loadEnvFile('.env');
} catch {
  // Sin .env: vale lo que haya en el entorno.
}

describe.skipIf(!process.env.DATABASE_URL)('crear el torneo en curso al confirmar la importación, contra la base', async () => {
  const { prisma } = await import('../../src/lib/prisma');
  const conectada = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  const it = conectada ? base : base.skip;
  const { confirmarImportacion, obtenerImportacion } = await import('../../src/modules/padron/importacion/importaciones.service');
  const { cerrarZonas } = await import('../../src/modules/competencia/cuadros.service');
  const { ErrorHttp } = await import('../../src/middleware/errores');

  const marca = `${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  const FUTURO = '2099-01-15';
  let admin: number;

  // La planilla de Tercera con los nombres separados como los separa el modelo.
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

  // Deja un cruce de la zona A sin jugar, de los dos lados.
  const sinJugarElCruce = (torneo: TorneoLeido, i: number, j: number) => {
    for (const [a, b] of [[i, j], [j, i]] as const) torneo.zonas[0].celdas[a][b] = { texto: '', tipo: 'sin_jugar', sets: [], setsAGuardar: null, ganador: null, problema: null };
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

  type Opciones = { usaRanking?: boolean; conRanking?: boolean; torneo?: TorneoLeido };
  async function lote(sufijo: string, { usaRanking = false, conRanking = false, torneo }: Opciones = {}) {
    const slug = `prueba-crear-${sufijo}-${marca}`;
    const { id: organizacionId } = await prisma.organizacion.create({ data: { nombre: 'Circuito', slug, usaRanking } });
    await prisma.adminOrganizacion.create({ data: { organizacionId, usuarioId: admin, rol: 'TITULAR' } });
    const { id: categoriaId } = await prisma.categoria.create({ data: { organizacionId, nombre: 'Tercera', orden: 0 } });
    const { id } = await prisma.importacionPadron.create({ data: { organizacionId, archivoNombre: 'Zonas Verano 2026.pdf', estado: 'PROCESADO' } });
    const zonas = { tipo: 'zonas', torneo: torneo ?? (await torneoDeTercera()), error: null, intentos: 1 };
    await prisma.hojaImportacion.createMany({
      data: [
        { importacionId: id, orden: 0, archivoNombre: 'Zonas Verano 2026.pdf', hoja: '', estado: 'PROCESADO', resumen: zonas as object },
        ...(conRanking ? [{ importacionId: id, orden: 1, archivoNombre: 'Ranking.xlsx', hoja: 'Segunda', estado: 'PROCESADO' as const, resumen: hojaDeRanking }] : []),
      ],
    });
    const hoja = (await prisma.hojaImportacion.findFirstOrThrow({ where: { importacionId: id, orden: 0 } })).id;
    return { slug, organizacionId, categoriaId, id, hoja };
  }

  const jugador = (organizacionId: number, categoriaId: number, nombre: string, apellido: string) =>
    prisma.jugador.create({ data: { organizacionId, categoriaId, nombre, apellido } });

  beforeAll(async () => {
    if (!conectada) return;
    admin = (await prisma.usuario.create({ data: { email: `admin.${marca}@example.com`, nombre: 'Admin', apellido: '' } })).id;
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    if (!conectada) return;
    // Los torneos primero: sus inscripciones no dejan borrar a los jugadores.
    await prisma.torneo.deleteMany({ where: { organizacion: { slug: { endsWith: `-${marca}` } } } });
    await prisma.organizacion.deleteMany({ where: { slug: { endsWith: `-${marca}` } } });
    await prisma.usuario.deleteMany({ where: { email: { endsWith: `.${marca}@example.com` } } });
  });

  it('confirmar crea el torneo con su estado, sus inscripciones, zonas, siembra, partidos y resultados', async () => {
    const { slug, organizacionId, categoriaId, id, hoja } = await lote('completo');
    const ibanez = await jugador(organizacionId, categoriaId, 'Matías', 'Ibáñez');

    const resultado = await confirmarImportacion(slug, admin, id, { decisiones: [] });

    expect(resultado).toMatchObject({ torneosCreados: 1 });
    const torneo = await prisma.torneo.findFirstOrThrow({
      where: { organizacionId },
      include: { inscripciones: { include: { pago: true } }, partidos: { include: { sets: { orderBy: { numero: 'asc' } } } }, categoria: true },
    });
    expect(torneo).toMatchObject({
      nombre: 'Verano 2026',
      edicion: 'Verano 2026',
      estado: 'GRUPOS_EN_CURSO',
      sorteoConfirmado: true,
      modoInscripcion: 'CERRADA',
      modoSorteo: 'MANUAL',
      importacionId: id,
      cantidadGrupos: 7,
      cupo: 28,
      clasificanPorGrupo: 2,
      tieneComplementaria: true,
      // Con 7 zonas de 4 y la tabla de mejores terceros, el Campeonato se completa.
      completarCampeonato: true,
      fechaInicio: null,
      etapaId: null,
    });
    expect(torneo.precio.toNumber()).toBe(0);
    expect(torneo.slugPublico).toBe('verano-2026');
    expect(torneo.categoria.nombre).toBe('Tercera');

    // Las inscripciones: una por jugador, pagadas por fuera y con monto 0.
    expect(torneo.inscripciones).toHaveLength(28);
    expect(torneo.inscripciones.every((i) => i.estado === 'PAGADA' && i.pago?.medio === 'OTRO' && i.pago.estado === 'APROBADO' && i.pago.monto.toNumber() === 0)).toBe(true);
    // El del padrón se vinculó y no se duplicó: los otros 27 son nuevos, de esta importación.
    expect(torneo.inscripciones.some((i) => i.jugadorId === ibanez.id)).toBe(true);
    expect(await prisma.jugador.count({ where: { organizacionId, apellido: 'Ibáñez' } })).toBe(1);
    expect(await prisma.jugador.count({ where: { organizacionId, importacionId: id } })).toBe(27);

    // Las zonas con las letras de la planilla y la siembra de 1 a 28.
    expect([...new Set(torneo.inscripciones.map((i) => i.grupo))].sort()).toEqual(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    expect(torneo.inscripciones.map((i) => i.posicionSiembra).sort((a, b) => a! - b!)).toEqual(Array.from({ length: 28 }, (_, k) => k + 1));

    // Los partidos: 42, todos con resultado, el W.O. sin sets guardados y el abandono con los completados (decisión 166).
    expect(torneo.partidos).toHaveLength(42);
    expect(torneo.partidos.every((p) => p.fechaLimite === null && p.ganadorId !== null)).toBe(true);
    const porEstado = (estado: string) => torneo.partidos.filter((p) => p.estado === estado);
    expect(porEstado('JUGADA').length).toBeGreaterThan(30);
    expect(porEstado('JUGADA').every((p) => p.sets.length >= 2)).toBe(true);
    for (const p of porEstado('WALKOVER')) expect(p.sets).toHaveLength(0);
    // El abandono "6/3 4/6 Wo" de la zona F: sets completados con el super tie-break 10-0 para quien siguió.
    const [abandono] = porEstado('ABANDONO');
    expect(porEstado('ABANDONO')).toHaveLength(1);
    expect(abandono.sets.map((s) => s.esSuperTieBreak)).toEqual([false, false, true]);
    expect(abandono.sets.map((s) => [s.gamesA, s.gamesB].sort((a, b) => a - b))).toEqual([[3, 6], [4, 6], [0, 10]]);
    // Un 3er set es un super tie-break.
    const conTercero = porEstado('JUGADA').find((p) => p.sets.length === 3)!;
    expect(conTercero.sets[2].esSuperTieBreak).toBe(true);

    // La importación queda confirmada y dice qué creó.
    const vista = await obtenerImportacion(slug, admin, id);
    expect(vista.estado).toBe('CONFIRMADO');
    expect(vista.torneosCreados).toMatchObject([{ id: torneo.id, nombre: 'Verano 2026', categoria: 'Tercera' }]);
    expect((await prisma.hojaImportacion.findUniqueOrThrow({ where: { id: hoja } })).estado).toBe('CONFIRMADO');
  });

  it('con partidos sin resultado y la fecha, los deja abiertos con la fecha límite y arma la fecha de inicio', async () => {
    const torneo = await torneoDeTercera();
    sinJugarElCruce(torneo, 0, 1);
    const { slug, organizacionId, id, hoja } = await lote('pendientes', { torneo });

    const vista = await obtenerImportacion(slug, admin, id);
    expect(vista.torneos[0].partidosSinResultado).toMatchObject({ sinJugar: 1, noSePudieron: [] });
    // El mismo partido, con su zona y su motivo, para mostrarlo en la zona.
    expect(vista.torneos[0].partidosSinResultado.noSeJugaron).toHaveLength(1);
    expect(vista.torneos[0].partidosSinResultado.noSeJugaron[0]).toMatchObject({ zona: 'A', motivo: 'Todavía no se jugó' });

    await confirmarImportacion(slug, admin, id, { decisiones: [], torneos: { [hoja]: { crear: true, zonasHasta: FUTURO, plazoGruposDias: 21, jugadores: {} } } });

    const creado = await prisma.torneo.findFirstOrThrow({ where: { organizacionId }, include: { partidos: true } });
    // Las zonas se juegan hasta el 15 de enero: con 21 días, empezaron el 26 de diciembre.
    expect(creado.fechaInicio?.toISOString().slice(0, 10)).toBe('2098-12-26');
    const abiertos = creado.partidos.filter((p) => p.ganadorId === null);
    expect(abiertos).toHaveLength(1);
    expect(abiertos[0].estado).toBe('PENDIENTE_COORDINACION');
    expect(abiertos[0].fechaLimite?.toISOString().slice(0, 10)).toBe(FUTURO);
    expect(creado.partidos.filter((p) => p.ganadorId !== null)).toHaveLength(41);
  });

  it('sin la fecha de las zonas, cuando hace falta, da un error de campo y no crea nada', async () => {
    const torneo = await torneoDeTercera();
    sinJugarElCruce(torneo, 0, 1);
    const { slug, organizacionId, id, hoja } = await lote('sin-fecha', { torneo });

    const error = await confirmarImportacion(slug, admin, id, { decisiones: [] }).catch((e) => e);

    expect(error).toBeInstanceOf(ErrorHttp);
    expect(error).toMatchObject({ estado: 400, codigo: 'DATOS_INVALIDOS', campos: { [`torneos.${hoja}.zonasHasta`]: 'Elegí hasta cuándo se juegan las zonas' } });
    expect(await prisma.torneo.count({ where: { organizacionId } })).toBe(0);
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(0);
    expect((await obtenerImportacion(slug, admin, id)).estado).toBe('PROCESADO');
  });

  it('un cruce con problema de celda se crea sin resultado y lo dice la vista con el motivo', async () => {
    const torneo = await torneoDeTercera();
    torneo.zonas[0].celdas[0][2]!.problema = 'Los dos lados del cruce no cuentan lo mismo';
    const { slug, id } = await lote('celda', { torneo });

    const [detectado] = (await obtenerImportacion(slug, admin, id)).torneos as TorneoDetectado[];

    expect(detectado.partidosSinResultado.sinJugar).toBe(0);
    expect(detectado.partidosSinResultado.noSePudieron).toHaveLength(1);
    expect(detectado.partidosSinResultado.noSePudieron[0]).toMatchObject({ zona: 'A', motivo: 'Los dos lados del cruce no cuentan lo mismo' });
    expect(detectado.partidosSinResultado.noSePudieron[0].jugadores).toHaveLength(2);
  });

  it('si falla la carga de un partido a mitad de camino, no queda nada del lote: ni el ranking ni el torneo', async () => {
    const { slug, organizacionId, id } = await lote('falla', { conRanking: true });
    let llamadas = 0;
    const original = resultados.guardarResultadoDelPartido;
    vi.spyOn(resultados, 'guardarResultadoDelPartido').mockImplementation(async (...args) => {
      if (++llamadas === 10) throw new Error('falló el partido 10');
      return original(...args);
    });

    await expect(confirmarImportacion(slug, admin, id, { decisiones: [] })).rejects.toThrow('falló el partido 10');

    expect(llamadas).toBe(10);
    expect(await prisma.torneo.count({ where: { organizacionId } })).toBe(0);
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(0);
    expect(await prisma.movimientoRanking.count({ where: { organizacionId } })).toBe(0);
    // Ni lo que se crea en el circuito: la categoría de la planilla de ranking y los torneos del calendario.
    expect(await prisma.categoria.count({ where: { organizacionId } })).toBe(1);
    expect(await prisma.etapa.count({ where: { organizacionId } })).toBe(0);
    const despues = await prisma.importacionPadron.findUniqueOrThrow({ where: { id } });
    expect(despues).toMatchObject({ estado: 'PROCESADO', aplicadaEn: null });
  });

  it('el emparejamiento vincula al del padrón, crea al nuevo y manda a revisión al que comparte apellido', async () => {
    const { slug, organizacionId, categoriaId, id, hoja } = await lote('emparejar');
    const ibanez = await jugador(organizacionId, categoriaId, 'Matías', 'Ibáñez');
    const otroQuiroga = await jugador(organizacionId, categoriaId, 'Carlos', 'Quiroga');

    // La vista dice qué se vincula, qué se crea y a quién hay que preguntarle, con sus candidatos.
    const [detectado] = (await obtenerImportacion(slug, admin, id)).torneos;
    expect(detectado.jugadoresDelTorneo).toMatchObject({ vinculados: 1, nuevos: 26 });
    expect(detectado.jugadoresDelTorneo.aRevisar).toHaveLength(1);
    const [dudoso] = detectado.jugadoresDelTorneo.aRevisar;
    expect(dudoso).toMatchObject({ enLaPlanilla: 'Quiroga Lautaro', zona: 'A', clave: '0.2' });
    expect(dudoso.candidatos).toEqual([{ id: otroQuiroga.id, nombre: 'Carlos', apellido: 'Quiroga', categoria: 'Tercera', ultimoTorneo: null, puntos: null }]);
    expect(detectado.impedimento).toBeNull();

    // Sin elegir, el torneo no se puede confirmar: un error de campo, y no se crea nada.
    const error = await confirmarImportacion(slug, admin, id, { decisiones: [] }).catch((e) => e);
    expect(error).toMatchObject({ estado: 400, campos: { [`torneos.${hoja}.jugadores.0.2`]: 'Elegí a quién corresponde Quiroga Lautaro' } });
    expect(await prisma.torneo.count({ where: { organizacionId } })).toBe(0);
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(2);

    // Elige que es otro: se crea. El vinculado y el nuevo no se duplican.
    await confirmarImportacion(slug, admin, id, { decisiones: [], torneos: { [hoja]: { crear: true, jugadores: { '0.2': 'nuevo' } } } });
    expect(await prisma.jugador.count({ where: { organizacionId, apellido: 'Quiroga' } })).toBe(2);
    const inscriptos = (await prisma.inscripcion.findMany({ where: { torneo: { organizacionId } } })).map((i) => i.jugadorId);
    expect(inscriptos).toHaveLength(28);
    expect(inscriptos).toContain(ibanez.id);
    expect(inscriptos).not.toContain(otroQuiroga.id);
  });

  it('elegir al del padrón en la revisión lo vincula en lugar de crear uno nuevo', async () => {
    const { slug, organizacionId, categoriaId, id, hoja } = await lote('elegir');
    const quiroga = await jugador(organizacionId, categoriaId, 'Lautaro', 'Quiroga Díaz');

    await confirmarImportacion(slug, admin, id, { decisiones: [], torneos: { [hoja]: { crear: true, jugadores: { '0.2': quiroga.id } } } });

    expect(await prisma.inscripcion.count({ where: { jugadorId: quiroga.id } })).toBe(1);
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(28);
  });

  it('un candidato que no es de los de la lista no se acepta', async () => {
    const { slug, organizacionId, categoriaId, id, hoja } = await lote('candidato-ajeno');
    await jugador(organizacionId, categoriaId, 'Carlos', 'Quiroga');
    const ajeno = await jugador(organizacionId, categoriaId, 'Pedro', 'Sosa');

    const error = await confirmarImportacion(slug, admin, id, { decisiones: [], torneos: { [hoja]: { crear: true, jugadores: { '0.2': ajeno.id } } } }).catch((e) => e);

    expect(error).toMatchObject({ estado: 400, campos: { [`torneos.${hoja}.jugadores.0.2`]: 'Elegí a quién corresponde Quiroga Lautaro' } });
    expect(await prisma.torneo.count({ where: { organizacionId } })).toBe(0);
  });

  it('un torneo que ya existe no se crea: la vista lo dice y confirmar lo deja afuera', async () => {
    const { slug, organizacionId, categoriaId, id, hoja } = await lote('existe');
    const existente = await prisma.torneo.create({ data: { organizacionId, categoriaId, nombre: 'verano 2026', edicion: 'verano 2026', cupo: 16, cantidadGrupos: 4 } });

    const [detectado] = (await obtenerImportacion(slug, admin, id)).torneos;
    expect(detectado.yaExiste).toBe(true);
    expect(detectado.impedimento).toBe('Ya existe el torneo Verano 2026 · Tercera');
    expect(detectado.yaExisten).toEqual([{ categoria: 'Tercera', id: existente.id }]);

    const resultado = await confirmarImportacion(slug, admin, id, { decisiones: [] });

    expect(resultado.torneosCreados).toBe(0);
    expect(await prisma.torneo.count({ where: { organizacionId } })).toBe(1);
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(0);
    const vista = await obtenerImportacion(slug, admin, id);
    expect(vista.estado).toBe('CONFIRMADO');
    expect(vista.torneosCreados).toEqual([]);
    expect((await prisma.hojaImportacion.findUniqueOrThrow({ where: { id: hoja } })).estado).toBe('DESCARTADO');
  });

  it('los candidatos traen su último torneo con inscripción paga y sus puntos en el ranking de su categoría', async () => {
    const { slug, organizacionId, categoriaId, id } = await lote('candidatos', { usaRanking: true });
    const etapa = await prisma.etapa.create({ data: { organizacionId, nombre: 'Verano', orden: 0 } });
    const quiroga = await jugador(organizacionId, categoriaId, 'Carlos', 'Quiroga');
    const otraCategoria = await prisma.categoria.create({ data: { organizacionId, nombre: 'Segunda', orden: 1 } });
    // Dos torneos con inscripción paga: vale el más reciente. Y una sin pagar, que no cuenta.
    const viejo = await prisma.torneo.create({ data: { organizacionId, categoriaId, nombre: 'Otoño 2025', edicion: 'Otoño 2025', cupo: 16, cantidadGrupos: 4 } });
    const nuevo = await prisma.torneo.create({ data: { organizacionId, categoriaId, nombre: 'Invierno 2026', edicion: 'Invierno 2026', cupo: 16, cantidadGrupos: 4 } });
    const sinPagar = await prisma.torneo.create({ data: { organizacionId, categoriaId, nombre: 'Primavera 2026', edicion: 'Primavera 2026', cupo: 16, cantidadGrupos: 4 } });
    await prisma.inscripcion.create({ data: { torneoId: viejo.id, jugadorId: quiroga.id, estado: 'PAGADA', creadoEn: new Date('2025-04-01') } });
    await prisma.inscripcion.create({ data: { torneoId: nuevo.id, jugadorId: quiroga.id, estado: 'PAGADA', creadoEn: new Date('2026-06-01') } });
    await prisma.inscripcion.create({ data: { torneoId: sinPagar.id, jugadorId: quiroga.id, estado: 'PENDIENTE_PAGO', creadoEn: new Date('2026-10-01') } });
    // Puntos de su categoría, y unos de otra que no cuentan.
    await prisma.movimientoRanking.createMany({
      data: [
        { organizacionId, categoriaId, jugadorId: quiroga.id, etapaId: etapa.id, puntos: 50, motivo: 'IMPORTACION_INICIAL', fecha: new Date('2025-01-01') },
        { organizacionId, categoriaId: otraCategoria.id, jugadorId: quiroga.id, etapaId: etapa.id, puntos: 100, motivo: 'IMPORTACION_INICIAL', fecha: new Date('2025-01-01') },
      ],
    });

    const [detectado] = (await obtenerImportacion(slug, admin, id)).torneos;

    expect(detectado.jugadoresDelTorneo.aRevisar[0].candidatos).toEqual([
      { id: quiroga.id, nombre: 'Carlos', apellido: 'Quiroga', categoria: 'Tercera', ultimoTorneo: 'Invierno 2026', puntos: 50 },
    ]);
  });

  it('sin la categoría ni el torneo del calendario en la planilla, se crea con los que elige la organización', async () => {
    const leido = await torneoDeTercera();
    const sinDatos: TorneoLeido = { ...leido, categoria: null, etapa: null };
    const { slug, organizacionId, categoriaId, id, hoja } = await lote('elegidas', { usaRanking: true, torneo: sinDatos });
    const segunda = await prisma.categoria.create({ data: { organizacionId, nombre: 'Segunda', orden: 1 } });
    const etapa = await prisma.etapa.create({ data: { organizacionId, nombre: 'Verano', orden: 0 } });

    // La vista no lo frena: lo que falta es elegir.
    const [detectado] = (await obtenerImportacion(slug, admin, id)).torneos;
    expect(detectado.impedimento).toBeNull();

    // Sin elegir la categoría, un error de campo y no se crea nada.
    const error = await confirmarImportacion(slug, admin, id, { decisiones: [], torneos: { [hoja]: { crear: true, jugadores: {} } } }).catch((e) => e);
    expect(error).toMatchObject({ estado: 400, campos: { [`torneos.${hoja}.categoria`]: 'Elegí la categoría' } });
    expect(await prisma.torneo.count({ where: { organizacionId } })).toBe(0);

    await confirmarImportacion(slug, admin, id, { decisiones: [], torneos: { [hoja]: { crear: true, categoria: 'Segunda', etapa: 'Verano', jugadores: {} } } });
    const torneo = await prisma.torneo.findFirstOrThrow({ where: { organizacionId } });
    expect(torneo).toMatchObject({ categoriaId: segunda.id, etapaId: etapa.id });
    expect(torneo.categoriaId).not.toBe(categoriaId);
  });

  it('con la categoría elegida a mano, un torneo que ya existe da 409 y no se crea otro', async () => {
    const leido = await torneoDeTercera();
    const { slug, organizacionId, categoriaId, id, hoja } = await lote('elegida-existe', { torneo: { ...leido, categoria: null } });
    const existente = await prisma.torneo.create({ data: { organizacionId, categoriaId, nombre: 'Verano 2026', edicion: 'Verano 2026', cupo: 16, cantidadGrupos: 4 } });

    // La vista dice qué torneos hay con esa edición, para saberlo antes de elegir la categoría.
    const [detectado] = (await obtenerImportacion(slug, admin, id)).torneos;
    expect(detectado.yaExisten).toEqual([{ categoria: 'Tercera', id: existente.id }]);
    expect(detectado.yaExiste).toBe(false);

    const error = await confirmarImportacion(slug, admin, id, { decisiones: [], torneos: { [hoja]: { crear: true, categoria: 'Tercera', jugadores: {} } } }).catch((e) => e);
    expect(error).toMatchObject({ estado: 409, campos: { [`torneos.${hoja}`]: 'Ya existe Verano 2026 · Tercera' } });
    expect(await prisma.torneo.count({ where: { organizacionId } })).toBe(1);
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(0);
  });

  it('un torneo que la organización deja sin crear no se crea y no frena el resto', async () => {
    const { slug, organizacionId, id, hoja } = await lote('apagado', { conRanking: true });

    const resultado = await confirmarImportacion(slug, admin, id, { decisiones: [], torneos: { [hoja]: { crear: false, jugadores: {} } } });

    expect(resultado).toMatchObject({ creados: 1, movimientosCreados: 1, torneosCreados: 0 });
    expect(await prisma.torneo.count({ where: { organizacionId } })).toBe(0);
    // Ni su categoría ni nada de lo suyo: solo lo del ranking.
    expect(await prisma.jugador.count({ where: { organizacionId } })).toBe(1);
  });

  it('con ranking, la siembra sale de los puntos del lote y el torneo cuelga de su torneo del calendario', async () => {
    const { slug, organizacionId, categoriaId, id } = await lote('ranking', { usaRanking: true });
    const etapa = await prisma.etapa.create({ data: { organizacionId, nombre: 'Verano', orden: 0 } });
    const ibanez = await jugador(organizacionId, categoriaId, 'Matías', 'Ibáñez');
    const penalva = await jugador(organizacionId, categoriaId, 'Ignacio', 'Peñalva');
    await prisma.movimientoRanking.createMany({
      data: [
        { organizacionId, categoriaId, jugadorId: ibanez.id, etapaId: etapa.id, puntos: 50, motivo: 'IMPORTACION_INICIAL', fecha: new Date('2025-01-01') },
        { organizacionId, categoriaId, jugadorId: penalva.id, etapaId: etapa.id, puntos: 100, motivo: 'IMPORTACION_INICIAL', fecha: new Date('2025-01-01') },
      ],
    });

    await confirmarImportacion(slug, admin, id, { decisiones: [] });

    const torneo = await prisma.torneo.findFirstOrThrow({ where: { organizacionId }, include: { inscripciones: true } });
    expect(torneo.etapaId).toBe(etapa.id);
    const posicion = (jugadorId: number) => torneo.inscripciones.find((i) => i.jugadorId === jugadorId)!.posicionSiembra;
    expect(posicion(penalva.id)).toBe(1);
    expect(posicion(ibanez.id)).toBe(2);
  });

  it('con el Campeonato completado, al cerrar las zonas entran los mejores terceros', async () => {
    const { slug, organizacionId, id } = await lote('terceros');

    await confirmarImportacion(slug, admin, id, { decisiones: [] });
    const torneo = await prisma.torneo.findFirstOrThrow({ where: { organizacionId }, select: { id: true } });
    const cuadros = await cerrarZonas(slug, admin, torneo.id);

    // 7 zonas: 14 clasificados y 2 mejores terceros hacen 16. Los otros 12 juegan el consuelo.
    expect(cuadros.completanElCampeonato).toBe(2);
    expect(cuadros.clasificadosPorGrupo).toBe(2);
    expect(await prisma.partido.count({ where: { torneoId: torneo.id, cuadro: 'CAMPEONATO' } })).toBe(15);
    expect(await prisma.partido.count({ where: { torneoId: torneo.id, cuadro: 'COMPLEMENTARIA' } })).toBe(11);
  });

  it('sin completar el Campeonato, los clasificados quedan con byes', async () => {
    const { slug, organizacionId, id, hoja } = await lote('sin-terceros');

    await confirmarImportacion(slug, admin, id, { decisiones: [], torneos: { [hoja]: { crear: true, completarCampeonato: false, jugadores: {} } } });
    const torneo = await prisma.torneo.findFirstOrThrow({ where: { organizacionId }, select: { id: true, completarCampeonato: true } });
    const cuadros = await cerrarZonas(slug, admin, torneo.id);

    expect(torneo.completarCampeonato).toBe(false);
    expect(cuadros.completanElCampeonato).toBe(0);
    // 14 clasificados: 13 partidos.
    expect(await prisma.partido.count({ where: { torneoId: torneo.id, cuadro: 'CAMPEONATO' } })).toBe(13);
  });

  it('con el cuadro consuelo apagado y otra cantidad de clasificados, el torneo guarda lo elegido', async () => {
    const { slug, organizacionId, id, hoja } = await lote('formato');

    await confirmarImportacion(slug, admin, id, {
      decisiones: [],
      torneos: { [hoja]: { crear: true, clasificanPorGrupo: 3, tieneComplementaria: false, completarCampeonato: false, plazoPorRondaDias: 5, jugadores: {} } },
    });

    expect(await prisma.torneo.findFirstOrThrow({ where: { organizacionId } })).toMatchObject({
      clasificanPorGrupo: 3,
      tieneComplementaria: false,
      completarCampeonato: false,
      plazoPorRondaDias: 5,
    });
  });
});
