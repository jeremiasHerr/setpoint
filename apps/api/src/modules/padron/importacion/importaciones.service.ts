import { extname } from 'node:path';
import { EstadoPartido, EstadoProcesoIA, MotivoMovimiento, type Prisma } from '@prisma/client';
import type {
  ConfigDeTorneos,
  DatosAplicarImportacion,
  DatosConfirmarImportacion,
  DecisionImportacion,
  FilaExtraida,
  HojaImportada,
  Importacion,
  ImportacionDelHistorial,
  ResultadoConfirmacion,
  ResultadoDeshacer,
  TorneoDetectado,
} from '@setpoint/shared';
import { puntosVigentes } from '../../ranking/ranking';
import { reservarUsoIA, registrarTokensIA } from '../../../lib/limite-ia';
import { DEL_PADRON, DEL_PADRON_ACTIVOS } from '../../../lib/padron';
import { organizacionAdministrada } from '../../../lib/permisos';
import { prisma } from '../../../lib/prisma';
import { ErrorHttp } from '../../../middleware/errores';
import { nombreEnLaPlanilla, type Auditoria } from './auditar';
import { contarFilas, planificarConfirmacion, yaExiste, type MovimientoAImportar, type PlanConfirmacion } from './confirmacion';
import { controlarEntreHojas } from './entre-hojas';
import { hojasRepetidas } from './misma-planilla';
import { grillaDeTrozos, type Grilla } from './leer-grilla-zonas';
import { PdfSinTexto, filasDeTrozos, trozosDelPdf } from './leer-pdf';
import { leerHojas, type FilaPlanilla } from './leer-planilla';
import { leerTexto } from './leer-texto';
import { decisionSegura, enOtraCategoria, filasARevisar } from './por-excepcion';
import { procesarHoja, type ContextoImportacion } from './procesar-planilla';
import { procesarZonas, type TorneoLeido } from './procesar-zonas';
import { crearTorneoEnCurso } from './crear-torneo-en-curso';
import {
  claveDeJugador,
  edicionDelTorneo,
  emparejar,
  impedimentoDelTorneo,
  planificarPartidos,
  terceroSetDelTorneo,
  valoresPorDefecto,
  type PersonaDelPadron,
} from './torneo-en-curso';

// La importación es un lote de archivos y hojas (decisión 012). Lo que se guarda de cada hoja en
// HojaImportacion.resumen: la confirmación lee la propuesta de acá, nunca del cliente.
type ResumenHoja = {
  // 'zonas' es la planilla de zonas de un torneo en curso: se lee, se audita, se muestra y al confirmar
  // crea el torneo. No tiene propuesta ni filas por revisar. Sin tipo, es un ranking.
  tipo?: 'zonas';
  torneo?: TorneoLeido;
  // El torneo que creó la hoja al confirmar: el final pone sus zonas al lado del PDF (decisión 209).
  torneoId?: number;
  // La categoría elegida al subir o detectada en la planilla, si ya existe en el circuito.
  categoriaId: number | null;
  // La detectada que el circuito todavía no tiene: se crea al confirmar (decisión 011).
  categoriaNueva: string | null;
  // Los torneos del calendario de la planilla, en el orden de sus columnas.
  etapas: string[];
  propuesta: FilaExtraida[];
  // Texto original de cada fila de la propuesta, por número de fila.
  textos: Record<number, string>;
  auditoria: Auditoria;
  modelo: string;
  versionPrompt: string;
  tokens: { entrada: number; salida: number };
  intentos: number;
  conteos: Importacion['conteos'];
  error: string | null;
  // Importación por excepción (decisión 118): por número de fila, las que van a revisión y por qué,
  // y las filas ya aplicadas (importadas, vinculadas o excluidas).
  revisar: Record<number, string>;
  aplicadas: number[];
  // Por número de fila, el jugador que quedó en cada fila aplicada y si lo dio de alta esta importación
  // (decisión 208): el final la muestra al lado de su puesto en el ranking. Las excluidas no están.
  jugadores?: Record<number, { id: number; nuevo: boolean }>;
  // Los jugadores del padrón que esta hoja pasó de categoría al vincularlos (decisión 213), con la categoría
  // que tenían y los movimientos que se les borraron de ella: deshacer los devuelve.
  movidos?: JugadorMovido[];
  // Una hoja que parece la misma planilla que otra del lote no se lee con IA (decisión 167): queda
  // PENDIENTE, con la otra y con sus filas ya leídas, para leerla igual si la organización lo pide.
  igualA?: { archivoNombre: string; hoja: string };
  filasLeidas?: FilaPlanilla[];
};

type MovimientoBorrado = Omit<Prisma.MovimientoRankingCreateManyInput, 'fecha'> & { fecha: string };
type JugadorMovido = { jugadorId: number; categoriaId: number | null; movimientos: MovimientoBorrado[] };

type HojaLeida = { id: number; archivoNombre: string; hoja: string; estado: EstadoProcesoIA; resumen: Partial<ResumenHoja> };

const CON_HOJAS = { hojas: { orderBy: { orden: 'asc' } } } satisfies Prisma.ImportacionPadronInclude;
type ImportacionConHojas = Prisma.ImportacionPadronGetPayload<{ include: typeof CON_HOJAS }>;

const SIN_CONTEOS = { existentes: 0, nuevos: 0, dudosos: 0, conProblemas: 0 };

// Las importaciones de antes de la decisión 012 guardan su única planilla en el resumen del lote:
// se leen como una hoja con id 0.
function hojasDe(importacion: ImportacionConHojas): HojaLeida[] {
  if (importacion.hojas.length > 0) {
    return importacion.hojas.map((h) => ({
      id: h.id,
      archivoNombre: h.archivoNombre,
      hoja: h.hoja,
      estado: h.estado,
      resumen: (h.resumen ?? {}) as Partial<ResumenHoja>,
    }));
  }
  const resumen = (importacion.resumen ?? {}) as Partial<ResumenHoja>;
  const estado = resumen.error ? EstadoProcesoIA.ERROR : importacion.estado;
  return [{ id: 0, archivoNombre: importacion.archivoNombre, hoja: '', estado, resumen }];
}

const leida = (h: HojaLeida) => h.estado !== EstadoProcesoIA.ERROR && h.estado !== EstadoProcesoIA.PENDIENTE;
const esDeZonas = (h: HojaLeida) => h.resumen.tipo === 'zonas';
// Lo que se aplica y se confirma: las hojas de ranking que se pudieron leer.
const delRanking = (h: HojaLeida) => leida(h) && !esDeZonas(h);

// Las etapas de la planilla, o las de los casilleros en una importación de antes de la v2.
function etapasDe(resumen: Partial<ResumenHoja>) {
  return resumen.etapas ?? [...new Set((resumen.propuesta ?? []).flatMap((f) => f.casilleros.map((c) => c.etapa)))];
}

const sinRepetir = (nombres: string[]) => {
  const vistos = new Set<string>();
  return nombres.filter((n) => !vistos.has(n.toLowerCase()) && vistos.add(n.toLowerCase()));
};

const conPuntos = (propuesta: FilaExtraida[]) => propuesta.some((f) => f.casilleros.some((c) => c.puntos > 0));

const sumar = (conteos: Importacion['conteos'][]) =>
  conteos.reduce(
    (total, c) => ({
      existentes: total.existentes + c.existentes,
      nuevos: total.nuevos + c.nuevos,
      dudosos: total.dudosos + c.dudosos,
      conProblemas: total.conProblemas + c.conProblemas,
    }),
    SIN_CONTEOS,
  );

// Lo que se crea en el circuito al confirmar: lo que las planillas traen y el circuito no tiene. Se
// calcula al consultar, porque la organización pudo cargarlo a mano mientras tanto.
async function loQueSeCrea(organizacionId: number, hojas: HojaLeida[]): Promise<Importacion['crea']> {
  const [organizacion, etapas] = await Promise.all([
    prisma.organizacion.findUniqueOrThrow({ where: { id: organizacionId }, select: { usaRanking: true } }),
    prisma.etapa.findMany({ where: { organizacionId, activa: true }, select: { nombre: true } }),
  ]);
  const activas = new Set(etapas.map((e) => e.nombre.toLowerCase()));
  return {
    categorias: sinRepetir(hojas.flatMap((h) => (h.resumen.categoriaId ? [] : h.resumen.categoriaNueva ?? []))),
    etapas: sinRepetir(hojas.flatMap((h) => etapasDe(h.resumen))).filter((e) => !activas.has(e.toLowerCase())),
    // Una organización que importa puntos tiene un ranking (decisión 098).
    ranking: !organizacion.usaRanking && hojas.some((h) => conPuntos(h.resumen.propuesta ?? [])),
  };
}

// Lo que la vista de un torneo necesita saber de la base: el padrón y los torneos que ya hay. El padrón
// suma a los jugadores que las hojas de ranking del lote van a dar de alta, que todavía no están: uno de
// las zonas que coincide con ellos se vincula cuando se confirma.
type ContextoDeTorneos = {
  padron: PersonaDelPadron[];
  torneos: { id: number; edicion: string; categoria: string }[];
};

// Cómo se ve un torneo detectado antes de crearlo: si se puede, con qué valores, qué partidos quedan
// sin resultado y qué jugadores hay que elegir. Es la misma cuenta que hace la creación.
function detallarTorneo(torneo: TorneoLeido, archivoNombre: string, error: string | null, { padron, torneos }: ContextoDeTorneos) {
  const edicion = edicionDelTorneo(torneo, archivoNombre);
  const categoria = torneo.categoria?.trim().toLowerCase() ?? null;
  // Los que ya hay con esa edición, en cualquier categoría: con la categoría elegida a mano también chocan.
  const yaExisten = torneos.filter((t) => t.edicion.toLowerCase() === edicion.toLowerCase()).map((t) => ({ categoria: t.categoria, id: t.id }));
  const yaExiste = categoria !== null && yaExisten.some((t) => t.categoria.toLowerCase() === categoria);
  const impedimento = error
    ? 'No se pudo leer la planilla'
    : yaExiste
      ? `Ya existe el torneo ${edicion} · ${torneo.categoria}`
      : impedimentoDelTorneo(torneo, null);

  const letraDe = (z: number) => torneo.zonas[z].letra ?? String(z + 1);
  const nombreDe = (z: number, fila: number) => torneo.zonas[z].jugadores[fila].enLaPlanilla;
  const partidos = planificarPartidos(torneo, (z, f) => z * 1000 + f + 1, terceroSetDelTorneo(torneo));

  const jugadoresDelTorneo: TorneoDetectado['jugadoresDelTorneo'] = { vinculados: 0, nuevos: 0, aRevisar: [] };
  torneo.zonas.forEach((zona, z) =>
    zona.jugadores.forEach((jugador, f) => {
      const e = emparejar(jugador.enLaPlanilla, padron);
      if (e.tipo === 'vincular') jugadoresDelTorneo.vinculados++;
      else if (e.tipo === 'crear') jugadoresDelTorneo.nuevos++;
      else {
        const candidatos = e.candidatos.filter((c) => c.id > 0).map((c) => ({ ...c, ultimoTorneo: null, puntos: null }));
        jugadoresDelTorneo.aRevisar.push({ clave: claveDeJugador(z, f), enLaPlanilla: jugador.enLaPlanilla, zona: letraDe(z), motivo: e.motivo, candidatos });
      }
    }),
  );

  return {
    yaExiste,
    yaExisten,
    impedimento,
    porDefecto: valoresPorDefecto(torneo),
    partidosSinResultado: {
      sinJugar: partidos.filter((p) => p.sinJugar).length,
      noSeJugaron: partidos
        .filter((p) => p.sinJugar)
        .map((p) => ({ zona: letraDe(p.zona), jugadores: [nombreDe(p.zona, p.i), nombreDe(p.zona, p.j)] as [string, string], motivo: p.motivo! })),
      noSePudieron: partidos
        .filter((p) => p.resultado === null && !p.sinJugar)
        .map((p) => ({ zona: letraDe(p.zona), jugadores: [nombreDe(p.zona, p.i), nombreDe(p.zona, p.j)] as [string, string], motivo: p.motivo! })),
    },
    jugadoresDelTorneo,
  };
}

// Los torneos de las hojas de zonas, con lo que ya existe en el circuito al consultar: la organización
// pudo crear la categoría o el torneo del calendario mientras tanto.
async function torneosDetectados(organizacionId: number, hojas: HojaLeida[]): Promise<TorneoDetectado[]> {
  const deZonas = hojas.filter(esDeZonas);
  if (deZonas.length === 0) return [];
  const [categorias, etapas, jugadores, torneosDelCircuito, todasLasCategorias] = await Promise.all([
    prisma.categoria.findMany({ where: { organizacionId, activa: true, suelta: false }, select: { nombre: true } }),
    prisma.etapa.findMany({ where: { organizacionId, activa: true }, select: { nombre: true } }),
    prisma.jugador.findMany({
      where: { organizacionId, ...DEL_PADRON_ACTIVOS },
      select: { id: true, nombre: true, apellido: true, categoria: { select: { nombre: true } } },
    }),
    prisma.torneo.findMany({ where: { organizacionId }, select: { id: true, edicion: true, nombre: true, categoria: { select: { nombre: true } } } }),
    prisma.categoria.findMany({ where: { organizacionId }, select: { id: true, nombre: true } }),
  ]);
  const nombreDeCategoria = new Map(todasLasCategorias.map((c) => [c.id, c.nombre]));
  // Las filas de ranking que se van a dar de alta al confirmar: con id negativo, que no se puede elegir.
  const porCrear: PersonaDelPadron[] = hojas.filter(delRanking).flatMap((h) =>
    (h.resumen.propuesta ?? [])
      .filter((f) => f.coincideCon === null && !(h.resumen.aplicadas ?? []).includes(f.fila))
      .map((f) => ({
        id: -(h.id * 10_000 + f.fila) - 1,
        nombre: f.nombre,
        apellido: f.apellido,
        categoria: (h.resumen.categoriaId ? nombreDeCategoria.get(h.resumen.categoriaId) : null) ?? h.resumen.categoriaNueva ?? null,
      })),
  );
  const contexto: ContextoDeTorneos = {
    padron: [...jugadores.map((j) => ({ id: j.id, nombre: j.nombre, apellido: j.apellido, categoria: j.categoria?.nombre ?? null })), ...porCrear],
    torneos: torneosDelCircuito.map((t) => ({ id: t.id, edicion: t.edicion ?? t.nombre, categoria: t.categoria.nombre })),
  };

  const existe = (nombres: { nombre: string }[], buscado: string | null | undefined) =>
    buscado ? nombres.some((n) => n.nombre.toLowerCase() === buscado.trim().toLowerCase()) : false;
  const detectados = deZonas.map(({ id, archivoNombre, estado, resumen }): TorneoDetectado => {
    const torneo = resumen.torneo ?? { ...torneoSinZonas, titulo: '' };
    const error = resumen.error ?? null;
    return {
      ...torneo,
      hojaId: id,
      archivoNombre,
      estado,
      error,
      categoriaExiste: existe(categorias, torneo.categoria),
      etapaExiste: existe(etapas, torneo.etapa),
      ...detallarTorneo(torneo, archivoNombre, error, contexto),
    };
  });
  return conDatosDeLosCandidatos(organizacionId, detectados);
}

// A cada candidato de los jugadores a revisar, lo que ayuda a distinguirlo de otro parecido: el último
// torneo donde tuvo una inscripción paga y, si el circuito lleva ranking, sus puntos vigentes en su
// categoría (la misma cuenta del ranking). Una consulta por cada cosa, no una por candidato.
async function conDatosDeLosCandidatos(organizacionId: number, torneos: TorneoDetectado[]): Promise<TorneoDetectado[]> {
  const ids = [...new Set(torneos.flatMap((t) => t.jugadoresDelTorneo.aRevisar.flatMap((j) => j.candidatos.map((c) => c.id))))];
  if (ids.length === 0) return torneos;

  const [organizacion, inscripciones, jugadores] = await Promise.all([
    prisma.organizacion.findUniqueOrThrow({ where: { id: organizacionId }, select: { usaRanking: true } }),
    prisma.inscripcion.findMany({
      where: { jugadorId: { in: ids }, estado: 'PAGADA', torneo: { organizacionId } },
      orderBy: [{ creadoEn: 'desc' }, { id: 'desc' }],
      select: { jugadorId: true, torneo: { select: { nombre: true } } },
    }),
    prisma.jugador.findMany({ where: { id: { in: ids }, organizacionId }, select: { id: true, categoriaId: true } }),
  ]);
  const ultimo = new Map<number, string>();
  for (const i of inscripciones) if (!ultimo.has(i.jugadorId)) ultimo.set(i.jugadorId, i.torneo.nombre);

  // Los movimientos de cada jugador, solo los de su categoría: cada una tiene su ranking.
  const categoriaDe = new Map(jugadores.map((j) => [j.id, j.categoriaId]));
  const puntos = new Map<number, number>();
  if (organizacion.usaRanking) {
    const movimientos = await prisma.movimientoRanking.findMany({
      where: { organizacionId, jugadorId: { in: ids } },
      select: { id: true, jugadorId: true, categoriaId: true, etapaId: true, puntos: true, fecha: true },
    });
    const porCategoria = new Map<number, typeof movimientos>();
    for (const m of movimientos) {
      if (m.categoriaId !== categoriaDe.get(m.jugadorId)) continue;
      porCategoria.set(m.categoriaId, [...(porCategoria.get(m.categoriaId) ?? []), m]);
    }
    for (const delaCategoria of porCategoria.values()) for (const [id, p] of puntosVigentes(delaCategoria)) puntos.set(id, p);
  }

  return torneos.map((t) => ({
    ...t,
    jugadoresDelTorneo: {
      ...t.jugadoresDelTorneo,
      aRevisar: t.jugadoresDelTorneo.aRevisar.map((j) => ({
        ...j,
        candidatos: j.candidatos.map((c) => ({ ...c, ultimoTorneo: ultimo.get(c.id) ?? null, puntos: organizacion.usaRanking ? (puntos.get(c.id) ?? 0) : null })),
      })),
    },
  }));
}

// Una planilla de zonas que no se pudo leer: sin zonas, con el motivo en la hoja.
const torneoSinZonas: TorneoLeido = {
  titulo: '', edicion: null, categoria: null, etapa: null, anio: null, cantidadDeZonas: 0, jugadores: 0, partidos: 0, jugados: 0,
  mejoresTerceros: false, mejoresCuartos: false, zonasSeguras: 0, zonasARevisar: 0, problemas: [], zonas: [],
};

type JugadorDeLaFila = { id: number; nuevo: boolean };

// El jugador que quedó en cada fila aplicada, por hoja (decisión 208). Las importaciones aplicadas antes
// de guardarlo no lo tienen: se reconstruye con los jugadores que dio de alta, por nombre y apellido, y,
// en las filas que se importaron solas, con su coincidencia en el padrón. Una fila revisada que se vinculó
// a mano no se puede reconstruir, porque la decisión no se guardaba. Un jugador que ya no existe (se unió
// con otro) deja su fila sin jugador.
async function jugadoresPorFila(importacionId: number, hojas: HojaLeida[]): Promise<Map<number, Record<number, JugadorDeLaFila>>> {
  const sinGuardar = (h: HojaLeida) => (h.resumen.aplicadas ?? []).some((fila) => h.resumen.jugadores?.[fila] === undefined);
  const viejas = hojas.filter(sinGuardar);
  const creados = viejas.length > 0
    ? await prisma.jugador.findMany({ where: { importacionId }, orderBy: { id: 'asc' }, select: { id: true, nombre: true, apellido: true } })
    : [];
  const ids = hojas.flatMap((h) => [
    ...Object.values(h.resumen.jugadores ?? {}).map((j) => j.id),
    ...(sinGuardar(h) ? (h.resumen.propuesta ?? []).flatMap((f) => (f.coincideCon !== null ? [f.coincideCon] : [])) : []),
  ]);
  const existen = new Set([
    ...(ids.length > 0 ? await prisma.jugador.findMany({ where: { id: { in: ids } }, select: { id: true } }) : []).map((j) => j.id),
    ...creados.map((j) => j.id),
  ]);

  const libres = [...creados];
  const porHoja = new Map<number, Record<number, JugadorDeLaFila>>();
  for (const h of hojas) {
    const jugadores: Record<number, JugadorDeLaFila> = { ...h.resumen.jugadores };
    if (sinGuardar(h)) {
      const aplicadas = new Set(h.resumen.aplicadas ?? []);
      for (const f of h.resumen.propuesta ?? []) {
        if (!aplicadas.has(f.fila) || jugadores[f.fila]) continue;
        const i = libres.findIndex((j) => j.nombre === f.nombre && j.apellido === f.apellido);
        if (i >= 0) jugadores[f.fila] = { id: libres.splice(i, 1)[0].id, nuevo: true };
        else if (f.coincideCon !== null && h.resumen.revisar?.[f.fila] === undefined) jugadores[f.fila] = { id: f.coincideCon, nuevo: false };
      }
    }
    for (const [fila, j] of Object.entries(jugadores)) if (!existen.has(j.id)) delete jugadores[Number(fila)];
    porHoja.set(h.id, jugadores);
  }
  return porHoja;
}

async function vista(importacion: ImportacionConHojas): Promise<Importacion> {
  const todas = hojasDe(importacion);
  // Las hojas de zonas van aparte, en torneos: no tienen filas que revisar ni se aplican.
  const hojas = todas.filter((h) => !esDeZonas(h));
  const idsCategorias = hojas.flatMap((h) => (h.resumen.categoriaId ? [h.resumen.categoriaId] : []));
  const categorias = await prisma.categoria.findMany({ where: { id: { in: idsCategorias } }, select: { id: true, nombre: true } });
  const nombreDe = new Map(categorias.map((c) => [c.id, c.nombre]));
  const leidas = hojas.filter(leida);
  const jugadoresDe = await jugadoresPorFila(importacion.id, hojas);

  const vistas: HojaImportada[] = hojas.map(({ id, archivoNombre, hoja, estado, resumen }) => {
    const aplicadas = new Set(resumen.aplicadas ?? []);
    const jugadores = jugadoresDe.get(id) ?? {};
    const posiciones = new Map([...(resumen.propuesta ?? [])].sort((a, b) => a.fila - b.fila).map((f, i) => [f.fila, i + 1]));
    return {
      id,
      archivoNombre,
      hoja,
      estado,
      conFilaVisible: /.(xlsx|xls|csv)$/i.test(archivoNombre),
      igualA: estado === EstadoProcesoIA.PENDIENTE ? resumen.igualA ?? null : null,
      error: resumen.error ?? null,
      categoria: (resumen.categoriaId ? nombreDe.get(resumen.categoriaId) : null) ?? resumen.categoriaNueva ?? null,
      propuesta: (resumen.propuesta ?? []).map((f) => ({
        ...f,
        enLaPlanilla: resumen.textos?.[f.fila] ?? '',
        revisar: resumen.revisar?.[f.fila] ?? null,
        aplicada: aplicadas.has(f.fila),
        posicion: posiciones.get(f.fila)!,
        jugador: jugadores[f.fila] ?? null,
      })),
      problemas: [...(resumen.auditoria?.globales ?? []), ...(resumen.auditoria?.porFila ?? [])],
      conteos: resumen.conteos ?? SIN_CONTEOS,
    };
  });
  const idsLeidas = new Set(leidas.map((h) => h.id));
  const filasLeidas = vistas.filter((h) => idsLeidas.has(h.id)).flatMap((h) => h.propuesta);

  return {
    id: importacion.id,
    archivoNombre: importacion.archivoNombre,
    estado: importacion.estado,
    creadoEn: importacion.creadoEn.toISOString(),
    aplicadaEn: importacion.aplicadaEn?.toISOString() ?? null,
    deshechaEn: importacion.deshechaEn?.toISOString() ?? null,
    confirmadaEn: importacion.confirmadaEn?.toISOString() ?? null,
    seguras: filasLeidas.filter((f) => f.revisar === null).length,
    aRevisar: filasLeidas.filter((f) => f.revisar !== null).length,
    error:
      importacion.estado === EstadoProcesoIA.ERROR
        ? (todas.length === 1 ? todas[0].resumen.error : null) ?? 'No pudimos leer ninguna de las planillas'
        : null,
    hojas: vistas,
    conteos: sumar(leidas.map((h) => h.resumen.conteos ?? SIN_CONTEOS)),
    crea: await loQueSeCrea(importacion.organizacionId, leidas),
    torneos: await torneosDetectados(importacion.organizacionId, todas),
    torneosCreados: await torneosCreados(importacion.id, todas),
    movimientos: await prisma.movimientoRanking.count({ where: { importacionId: importacion.id } }),
  };
}

const PARTIDO_RESUELTO: EstadoPartido[] = [EstadoPartido.JUGADA, EstadoPartido.WALKOVER, EstadoPartido.ABANDONO, EstadoPartido.DOBLE_WALKOVER];

// Los torneos que creó la importación, con lo que quedó adentro: para el final y para abrir el tablero.
// Cada uno con la hoja de la que salió; las importaciones de antes de la decisión 209 no la guardan, y
// solo se sabe si el lote tiene una sola hoja de zonas y un solo torneo.
async function torneosCreados(importacionId: number, hojas: HojaLeida[]): Promise<Importacion['torneosCreados']> {
  const torneos = await prisma.torneo.findMany({
    where: { importacionId },
    orderBy: { id: 'asc' },
    select: {
      id: true,
      edicion: true,
      nombre: true,
      clasificanPorGrupo: true,
      completarCampeonato: true,
      categoria: { select: { nombre: true } },
    },
  });
  const deZonas = hojas.filter(esDeZonas);
  const hojaDe = (torneoId: number) =>
    deZonas.find((h) => h.resumen.torneoId === torneoId)?.id ??
    (deZonas.length === 1 && torneos.length === 1 && deZonas[0].resumen.torneoId === undefined ? deZonas[0].id : null);
  return Promise.all(
    torneos.map(async (t) => {
      const delTorneo = { torneoId: t.id };
      const [inscriptos, conResultado, abiertos, jugadoresNuevos] = await Promise.all([
        prisma.inscripcion.count({ where: { ...delTorneo, estado: 'PAGADA' } }),
        prisma.partido.count({ where: { ...delTorneo, estado: { in: PARTIDO_RESUELTO } } }),
        prisma.partido.aggregate({
          where: { ...delTorneo, estado: { notIn: [...PARTIDO_RESUELTO, EstadoPartido.CANCELADA] } },
          _count: true,
          _max: { fechaLimite: true },
        }),
        prisma.inscripcion.count({ where: { ...delTorneo, jugador: { importacionId } } }),
      ]);
      return {
        id: t.id,
        hojaId: hojaDe(t.id),
        nombre: t.edicion ?? t.nombre,
        categoria: t.categoria.nombre,
        clasificanPorGrupo: t.clasificanPorGrupo,
        completarCampeonato: t.completarCampeonato,
        inscriptos,
        conResultado,
        paraJugar: abiertos._count,
        fechaLimite: abiertos._max.fechaLimite?.toISOString() ?? null,
        jugadoresNuevos,
      };
    }),
  );
}

async function importacionDe(organizacionId: number, id: number) {
  // El filtro por organización es el aislamiento: el id solo no alcanza.
  const importacion = Number.isInteger(id)
    ? await prisma.importacionPadron.findFirst({ where: { id, organizacionId }, include: CON_HOJAS })
    : null;
  if (!importacion) throw new ErrorHttp(404, 'IMPORTACION_NO_ENCONTRADA');
  return importacion;
}

const categoriaDelCircuito = (organizacionId: number, nombre: string) =>
  prisma.categoria.findFirst({
    where: { organizacionId, activa: true, suelta: false, nombre: { equals: nombre.trim(), mode: 'insensitive' } },
    select: { id: true, nombre: true },
  });

async function idDeCategoria(organizacionId: number, nombre: string) {
  const categoria = await categoriaDelCircuito(organizacionId, nombre);
  if (!categoria) throw new ErrorHttp(400, 'CATEGORIA_NO_ENCONTRADA');
  return categoria.id;
}

// Crea en el circuito las categorías o etapas que faltan, o reactiva las que se habían quitado: el
// nombre es único aunque esté inactiva. Como en Tu circuito, una categoría de torneo suelto con el
// mismo nombre pasa a ser del circuito. Devuelve el id de cada una, por nombre en minúscula.
async function asegurarEnElCircuito(
  tx: Prisma.TransactionClient,
  modelo: 'categoria' | 'etapa',
  organizacionId: number,
  nombres: string[],
) {
  // Categoria y Etapa tienen las mismas columnas: se opera sobre las dos con el mismo delegado.
  const delegado = (modelo === 'categoria' ? tx.categoria : tx.etapa) as Prisma.CategoriaDelegate;
  const existentes = await delegado.findMany({ where: { organizacionId } });
  const porNombre = new Map(existentes.map((fila) => [fila.nombre.toLowerCase(), fila]));
  let orden = Math.max(-1, ...existentes.filter((f) => f.activa).map((f) => f.orden)) + 1;
  const delCircuito = modelo === 'categoria' ? { suelta: false } : {};

  const ids = new Map<string, number>();
  for (const nombre of nombres) {
    const clave = nombre.toLowerCase();
    const existente = porNombre.get(clave);
    if (existente?.activa && !existente.suelta) {
      ids.set(clave, existente.id);
    } else if (existente) {
      await delegado.update({ where: { id: existente.id }, data: { activa: true, orden: orden++, ...delCircuito } });
      ids.set(clave, existente.id);
    } else {
      const { id } = await delegado.create({ data: { organizacionId, nombre, orden: orden++ }, select: { id: true } });
      ids.set(clave, id);
    }
  }
  return ids;
}

// Un archivo subido, o el texto pegado (decisión 141), que se procesa como un archivo más.
export type ArchivoSubido = { nombre: string; contenido: Buffer; esTexto?: boolean };

// Una hoja de ranking tiene filas; una de zonas, la grilla de sus zonas (sin filas).
type HojaDelArchivo = { nombre: string; filas: FilaPlanilla[]; grilla?: Grilla };

type HojaPorProcesar = { archivo: ArchivoSubido; hoja: HojaDelArchivo | null; error: string | null };

type HojaProcesada = { archivoNombre: string; hoja: string; resumen: Partial<ResumenHoja>; crudos: string[] | null };

// Las hojas de un archivo: una por hoja de la planilla, y una sola en un PDF o un texto pegado, que
// se leen como una planilla de una hoja (decisión 141).
async function leerArchivo(archivo: ArchivoSubido): Promise<HojaDelArchivo[]> {
  if (archivo.esTexto) return [{ nombre: '', filas: leerTexto(archivo.contenido.toString('utf8')) }];
  if (extname(archivo.nombre).toLowerCase() === '.pdf') {
    // Un PDF con los totales de una zona (Partidos ganados, Dif SET, Dif game, Puesto) es la planilla
    // de zonas de un torneo en curso, y se lee como una grilla; si no, es un ranking. Un Excel con la
    // misma grilla todavía no se lee: pasa por el camino del ranking.
    const trozos = await trozosDelPdf(archivo.contenido);
    if (trozos.length === 0) throw new PdfSinTexto();
    const grilla = grillaDeTrozos(trozos);
    if (grilla) return [{ nombre: '', filas: [], grilla }];
    return [{ nombre: '', filas: filasDeTrozos(trozos) }];
  }
  return leerHojas(archivo.contenido, archivo.nombre);
}

// Las hojas con datos de cada archivo. Un archivo que no se puede abrir o no tiene datos queda como
// una hoja con error: no frena a los demás.
async function hojasPorProcesar(archivos: ArchivoSubido[]): Promise<HojaPorProcesar[]> {
  const porArchivo = await Promise.all(
    archivos.map(async (archivo): Promise<HojaPorProcesar[]> => {
      try {
        const hojas = (await leerArchivo(archivo)).filter((h) => h.filas.length > 0 || h.grilla);
        if (hojas.length === 0) return [{ archivo, hoja: null, error: archivo.esTexto ? 'El texto está vacío' : 'El archivo no tiene datos' }];
        return hojas.map((hoja) => ({ archivo, hoja, error: null }));
      } catch (err) {
        // Un PDF escaneado es una imagen: no hay texto contra el cual auditar los números.
        const error = err instanceof PdfSinTexto
          ? 'El PDF no tiene texto: parece escaneado. Subí el Excel o pegá el ranking como texto'
          : 'No pudimos abrir el archivo';
        return [{ archivo, hoja: null, error }];
      }
    }),
  );
  return porArchivo.flat();
}

// Una hoja con IA: la categoría, la propuesta, la auditoría y los textos de cada fila. Un fallo de
// la IA o de la red no se propaga: queda como el error de la hoja.
async function procesarUnaHoja(
  organizacionId: number,
  { archivo, hoja }: { archivo: { nombre: string }; hoja: { nombre: string; filas: FilaPlanilla[] } },
  contexto: Omit<ContextoImportacion, 'archivo'>,
  categoriaElegida: number | null,
): Promise<HojaProcesada> {
  try {
    // Sin etapas ni categorías, la IA las detecta en la planilla y se crean al confirmar (decisión 011).
    const resultado = await procesarHoja(hoja, { ...contexto, archivo: archivo.nombre });

    // La detectada se usa si no se eligió una al subir: la que ya existe, o una nueva.
    let categoriaId = categoriaElegida;
    let categoriaNueva: string | null = null;
    const detectada = resultado.ok ? resultado.respuesta.categoria?.trim() || null : null;
    if (categoriaId === null && detectada) {
      categoriaId = (await categoriaDelCircuito(organizacionId, detectada))?.id ?? null;
      if (categoriaId === null) categoriaNueva = detectada;
    }

    const propuesta = resultado.ok ? resultado.respuesta.jugadores : [];
    const auditoria = resultado.auditoria ?? { globales: [], porFila: [] };
    const error = resultado.ok
      ? resultado.respuesta.esPlanillaDeJugadores ? null : `No parece una planilla de jugadores: ${resultado.respuesta.motivo ?? 'sin motivo'}`
      : resultado.error;

    // Las celdas de texto de la fila, sin los números: el nombre como lo escribió la organización.
    const filasPropuestas = new Set(propuesta.map((j) => j.fila));
    const textos = Object.fromEntries(
      hoja.filas
        .filter((f) => filasPropuestas.has(f.fila))
        .map((f) => [
          f.fila,
          nombreEnLaPlanilla(f.celdas),
        ]),
    );

    return {
      archivoNombre: archivo.nombre,
      hoja: hoja.nombre,
      crudos: resultado.crudos,
      resumen: {
        categoriaId,
        categoriaNueva,
        etapas: resultado.ok ? resultado.respuesta.etapas : [],
        propuesta,
        textos,
        auditoria,
        modelo: resultado.modelo,
        versionPrompt: resultado.versionPrompt,
        tokens: resultado.tokens,
        intentos: resultado.intentos,
        conteos: contarFilas(propuesta, auditoria.porFila),
        error,
      },
    };
  } catch (err) {
    console.error(err);
    const error = `No se pudo procesar la planilla: ${err instanceof Error ? err.message : String(err)}`;
    return { archivoNombre: archivo.nombre, hoja: hoja.nombre, crudos: null, resumen: { categoriaId: categoriaElegida, error } };
  }
}

// Una planilla de zonas con IA: el torneo detectado y la auditoría de cada zona. No crea nada. Un fallo
// de la IA o de la red queda como el error de la hoja, sin zonas.
async function procesarUnTorneo(
  { archivo, hoja }: { archivo: ArchivoSubido; hoja: HojaDelArchivo },
  contexto: Omit<ContextoImportacion, 'archivo' | 'padron'>,
): Promise<HojaProcesada> {
  const grilla = hoja.grilla!;
  try {
    const resultado = await procesarZonas(grilla, { ...contexto, archivo: archivo.nombre });
    const torneo = resultado.ok
      ? resultado.torneo
      : { ...torneoSinZonas, titulo: grilla.titulo, mejoresTerceros: grilla.mejoresTerceros, mejoresCuartos: grilla.mejoresCuartos, problemas: resultado.auditoria?.globales ?? [] };
    return {
      archivoNombre: archivo.nombre,
      hoja: hoja.nombre,
      crudos: resultado.crudos,
      resumen: {
        tipo: 'zonas',
        torneo,
        modelo: resultado.modelo,
        versionPrompt: resultado.versionPrompt,
        tokens: resultado.tokens,
        intentos: resultado.intentos,
        error: resultado.ok ? null : resultado.error,
      },
    };
  } catch (err) {
    console.error(err);
    const error = `No se pudo procesar la planilla: ${err instanceof Error ? err.message : String(err)}`;
    return { archivoNombre: archivo.nombre, hoja: hoja.nombre, crudos: null, resumen: { tipo: 'zonas', torneo: { ...torneoSinZonas, titulo: grilla.titulo }, error } };
  }
}

// Lo que ya tiene el circuito, para que la IA use esos nombres, y el padrón con el que coincidir.
async function contextoDeLaIA(organizacionId: number) {
  const [padron, etapas, categorias] = await Promise.all([
    prisma.jugador.findMany({ where: { organizacionId, ...DEL_PADRON_ACTIVOS }, select: { id: true, nombre: true, apellido: true } }),
    prisma.etapa.findMany({ where: { organizacionId, activa: true }, orderBy: { orden: 'asc' }, select: { nombre: true } }),
    prisma.categoria.findMany({ where: { organizacionId, activa: true, suelta: false }, orderBy: { orden: 'asc' }, select: { nombre: true } }),
  ]);
  return { padron, contexto: { padron, etapas: etapas.map((e) => e.nombre), categorias: categorias.map((c) => c.nombre), hoy: new Date() } };
}

// Una hoja que parece la misma planilla que otra del lote: no se llama al modelo ni se gasta IA. Guarda
// las filas ya leídas, para poder leerla igual si la organización lo pide (decisión 167).
function hojaSalteada(archivo: ArchivoSubido, hoja: HojaDelArchivo, otra: HojaPorProcesar): HojaProcesada {
  return {
    archivoNombre: archivo.nombre,
    hoja: hoja.nombre,
    crudos: null,
    resumen: { categoriaId: null, error: null, igualA: { archivoNombre: otra.archivo.nombre, hoja: otra.hoja?.nombre ?? '' }, filasLeidas: hoja.filas },
  };
}

type HojaDelLote = { id: number; archivoNombre: string; hoja: string; resumen: Partial<ResumenHoja> };

// Un jugador va en una sola categoría: si aparece en dos hojas, va a revisión en las dos (decisión 012).
// Suma los problemas al resumen de cada hoja, sin repetir los que ya tiene ni tocar las filas ya
// aplicadas. Devuelve los ids de las hojas que cambiaron.
function controlarLote(hojas: HojaDelLote[], nombreCategoria: Map<number, string>) {
  const conPropuesta = hojas.flatMap((h) =>
    h.resumen.error || h.resumen.igualA || h.resumen.tipo === 'zonas'
      ? []
      : [{ id: h.id, archivoNombre: h.archivoNombre, hoja: h.hoja, propuesta: h.resumen.propuesta ?? [], textos: h.resumen.textos, categoria: (h.resumen.categoriaId ? nombreCategoria.get(h.resumen.categoriaId) : null) ?? h.resumen.categoriaNueva ?? h.hoja }],
  );
  const cambiadas = new Set<number>();
  for (const [id, problemas] of controlarEntreHojas(conPropuesta)) {
    const { resumen } = hojas.find((h) => h.id === id)!;
    const porFila = resumen.auditoria?.porFila ?? [];
    const aplicadas = new Set(resumen.aplicadas ?? []);
    const nuevos = problemas.filter((p) => !aplicadas.has(p.fila!) && !porFila.some((q) => q.fila === p.fila && q.detalle === p.detalle));
    if (nuevos.length === 0) continue;
    resumen.auditoria = { globales: resumen.auditoria?.globales ?? [], porFila: [...porFila, ...nuevos] };
    resumen.conteos = contarFilas(resumen.propuesta ?? [], resumen.auditoria.porFila);
    cambiadas.add(id);
  }
  return cambiadas;
}

// Sube las planillas y las procesa con IA, cada hoja por separado y en paralelo (decisión 012). El
// lote queda PROCESADO, listo para revisar, si se pudo leer al menos una hoja; si no, ERROR.
// La categoría elegida al subir vale solo si el lote es una sola hoja; si no, se toma la que diga
// cada planilla (decisión 011).
export async function crearImportacion(slug: string, usuarioId: number, archivos: ArchivoSubido[], categoria: string | null) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const categoriaElegida = categoria ? await idDeCategoria(organizacionId, categoria) : null;
  // Antes de llamar al modelo: si se pasó un límite, 429 sin gastar nada (decisión 121).
  const usoId = await reservarUsoIA(organizacionId, usuarioId, 'IMPORTACION');

  const importacion = await prisma.importacionPadron.create({
    data: {
      organizacionId,
      archivoNombre: archivos.length === 1 ? archivos[0].nombre : `${archivos.length} archivos`,
    },
  });

  const { padron, contexto } = await contextoDeLaIA(organizacionId);

  const porProcesar = await hojasPorProcesar(archivos);
  const fija = porProcesar.length === 1 ? categoriaElegida : null;
  // La misma planilla en otro formato no se lee dos veces: la segunda se saltea (decisión 167).
  const repetidas = hojasRepetidas(porProcesar.map((p) => (p.hoja && !p.hoja.grilla ? p.hoja.filas : null)));
  const procesadas = await Promise.all(
    porProcesar.map(({ archivo, hoja, error }, i): Promise<HojaProcesada> | HojaProcesada => {
      const igual = repetidas[i];
      if (hoja && igual !== null) return hojaSalteada(archivo, hoja, porProcesar[igual]);
      return hoja?.grilla
        ? procesarUnTorneo({ archivo, hoja }, contexto)
        : hoja
        ? procesarUnaHoja(organizacionId, { archivo, hoja }, contexto, fija)
        : { archivoNombre: archivo.nombre, hoja: '', crudos: null, resumen: { categoriaId: null, error } };
    }),
  );

  await registrarTokensIA(
    usoId,
    procesadas.reduce((suma, p) => ({ entrada: suma.entrada + (p.resumen.tokens?.entrada ?? 0), salida: suma.salida + (p.resumen.tokens?.salida ?? 0) }), { entrada: 0, salida: 0 }),
  );

  // Un jugador va en una sola categoría: si aparece en dos hojas, va a revisión en las dos.
  const nombreCategoria = new Map((await prisma.categoria.findMany({ where: { organizacionId }, select: { id: true, nombre: true } })).map((c) => [c.id, c.nombre]));
  controlarLote(procesadas.map((p, i) => ({ id: i, ...p })), nombreCategoria);
  // Qué va a revisión, con el control entre hojas ya sumado (decisión 118).
  for (const { resumen } of procesadas) {
    if (resumen.error || resumen.igualA || resumen.tipo === 'zonas') continue;
    resumen.revisar = filasARevisar(resumen.propuesta ?? [], resumen.auditoria ?? { globales: [], porFila: [] }, padron);
    resumen.aplicadas = [];
  }

  // Una hoja salteada por repetida tampoco se leyó.
  const algunaLeida = procesadas.some((p) => !p.resumen.error && !p.resumen.igualA);
  // Una hoja de zonas se lee y se muestra, pero no se aplica: lo seguro que se aplica solo es de las de ranking.
  const algunaDeRanking = procesadas.some((p) => !p.resumen.error && !p.resumen.igualA && p.resumen.tipo !== 'zonas');
  await prisma.$transaction([
    prisma.hojaImportacion.createMany({
      data: procesadas.map((p, orden) => ({
        importacionId: importacion.id,
        orden,
        archivoNombre: p.archivoNombre,
        hoja: p.hoja,
        estado: p.resumen.error ? EstadoProcesoIA.ERROR : p.resumen.igualA ? EstadoProcesoIA.PENDIENTE : EstadoProcesoIA.PROCESADO,
        resumen: p.resumen as Prisma.InputJsonValue,
        respuestaCruda: p.crudos ?? undefined,
      })),
    }),
    prisma.importacionPadron.update({
      where: { id: importacion.id },
      data: { estado: algunaLeida ? EstadoProcesoIA.PROCESADO : EstadoProcesoIA.ERROR },
    }),
  ]);

  // Lo seguro se aplica sin preguntar, salvo que haya que crear algo en el circuito o elegir una
  // categoría: esa confirmación va antes (decisión 118). Si falla, queda para aplicar desde la revisión.
  const leidaAhora = await importacionDe(organizacionId, importacion.id);
  if (algunaDeRanking && !(await necesitaConfirmar(organizacionId, hojasDe(leidaAhora).filter(delRanking)))) {
    try {
      await aplicarEnUnaTransaccion(organizacionId, importacion.id, {}, null, null);
    } catch (err) {
      console.error(err);
    }
  }

  return vista(await importacionDe(organizacionId, importacion.id));
}

// Si antes de aplicar hay que preguntar algo sobre el circuito: categorías o torneos del calendario
// nuevos, encender el ranking, o una hoja que no dice su categoría.
async function necesitaConfirmar(organizacionId: number, hojas: HojaLeida[]) {
  const crea = await loQueSeCrea(organizacionId, hojas);
  const sinCategoria = hojas.some((h) => !h.resumen.categoriaId && !h.resumen.categoriaNueva);
  return crea.categorias.length > 0 || crea.etapas.length > 0 || crea.ranking || sinCategoria;
}

export async function obtenerImportacion(slug: string, usuarioId: number, id: number) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  return vista(await importacionDe(organizacionId, id));
}

// La categoría de cada hoja, por id de hoja: la que se eligió o detectó al subir, y si la planilla no
// la decía, la que se eligió al revisar. La que ya existía pudo darse de baja entre la subida y ahora.
async function categoriasDeLasHojas(
  tx: Prisma.TransactionClient,
  organizacionId: number,
  hojas: HojaLeida[],
  elegidas: Record<string, string>,
) {
  const categoriaDe = new Map<number, string>();
  const faltan: Record<string, string> = {};
  for (const hoja of hojas) {
    let nombre = hoja.resumen.categoriaNueva ?? elegidas[String(hoja.id)]?.trim() ?? null;
    if (hoja.resumen.categoriaId) {
      const categoria = await tx.categoria.findFirst({
        where: { id: hoja.resumen.categoriaId, organizacionId, activa: true, suelta: false },
        select: { nombre: true },
      });
      if (!categoria) throw new ErrorHttp(409, 'CATEGORIA_NO_ENCONTRADA');
      nombre = categoria.nombre;
    }
    if (nombre) categoriaDe.set(hoja.id, nombre);
    else faltan[`categorias.${hoja.id}`] = 'Elegí la categoría de la planilla';
  }
  if (Object.keys(faltan).length > 0) throw new ErrorHttp(400, 'DATOS_INVALIDOS', faltan);
  return categoriaDe;
}

// Lo que se guarda de la hoja después de aplicar. Las importaciones de antes de la decisión 012 lo
// tienen en el resumen del lote (hoja con id 0).
async function guardarResumen(tx: Prisma.TransactionClient, importacionId: number, hoja: HojaLeida, resumen: Partial<ResumenHoja>) {
  const datos = { resumen: resumen as Prisma.InputJsonValue };
  if (hoja.id === 0) await tx.importacionPadron.update({ where: { id: importacionId }, data: datos });
  else await tx.hojaImportacion.update({ where: { id: hoja.id }, data: datos });
}

// Aplica en una sola transacción lo que toca del lote (decisión 118). Sin decisiones de la
// organización, solo las filas seguras: es lo que se hace sin preguntar. Con decisiones, además las
// filas a revisar. La primera vez, la revisión se recalcula contra el padrón de ahora, que pudo
// cambiar desde la subida, y se crean en el circuito las categorías y los torneos del calendario que
// faltan (decisión 011) y se enciende el ranking si hay puntos (decisión 098).
// Los torneos de las planillas de zonas se crean al final, cuando ya no queda ninguna fila por aplicar
// y la organización mandó lo que eligió de ellos (`torneos`): así la siembra ve los puntos recién
// cargados. Cuando no queda nada sin aplicar, la importación queda CONFIRMADO. Si algo falla, no queda
// nada, ni el ranking ni los torneos. Las hojas que no se pudieron leer quedan afuera.
async function aplicarEnUnaTransaccion(
  organizacionId: number,
  id: number,
  elegidas: Record<string, string>,
  decisionesDeRevision: DecisionImportacion[] | null,
  torneos: ConfigDeTorneos | null,
  // Solo las filas seguras de esta hoja, en una importación que ya se aplicó: la hoja que se leyó
  // después, con "Leerla igual" (decisión 167).
  soloHoja: number | null = null,
): Promise<ResultadoConfirmacion> {
  return prisma.$transaction(async (tx) => {
    // Con el estado en la condición, dos aplicaciones simultáneas no pasan las dos: la segunda espera
    // el bloqueo de la fila y ya no la encuentra. Al confirmar, la escritura solo toma el bloqueo.
    const soloSeguras = decisionesDeRevision === null;
    const primeraTanda = soloSeguras && soloHoja === null;
    const tomada = await tx.importacionPadron.updateMany({
      where: { id, organizacionId, estado: EstadoProcesoIA.PROCESADO, ...(primeraTanda ? { aplicadaEn: null } : {}) },
      data: primeraTanda ? { aplicadaEn: new Date() } : { estado: EstadoProcesoIA.PROCESADO },
    });
    if (tomada.count === 0) throw new ErrorHttp(409, 'IMPORTACION_NO_PENDIENTE');

    const importacion = await tx.importacionPadron.findUniqueOrThrow({ where: { id }, include: CON_HOJAS });
    const primeraVez = (hoja: HojaLeida) => (soloSeguras ? soloHoja === null || hoja.id === soloHoja : importacion.aplicadaEn === null);
    const hojas = hojasDe(importacion).filter(delRanking);
    // Las planillas de zonas que todavía no se crearon ni se descartaron.
    const hojasDeTorneos = hojasDe(importacion).filter((h) => esDeZonas(h) && h.estado === EstadoProcesoIA.PROCESADO && h.resumen.torneo);
    const idsHojas = new Set(hojas.map((h) => h.id));
    if ((decisionesDeRevision ?? []).some((d) => !idsHojas.has(d.hoja))) {
      throw new ErrorHttp(400, 'DATOS_INVALIDOS', { decisiones: 'Hay decisiones para una hoja que no está en la importación' });
    }

    const categoriaDe = await categoriasDeLasHojas(tx, organizacionId, hojas, elegidas);
    const padron = await tx.jugador.findMany({
      where: { organizacionId, ...DEL_PADRON },
      select: { id: true, nombre: true, apellido: true, activo: true, categoria: { select: { nombre: true } } },
    });
    const categoriasDelPadron = padron.map((j) => ({ id: j.id, categoria: j.categoria?.nombre ?? null }));
    const idsJugadores = new Set(padron.map((j) => j.id));
    const delPadron = padron.filter((j) => j.activo);

    const planes = hojas.map((hoja) => {
      const propuesta = hoja.resumen.propuesta ?? [];
      const auditoria = hoja.resumen.auditoria ?? { globales: [], porFila: [] };
      const primera = primeraVez(hoja);
      // Quien está en otra categoría va a revisión: vincularlo lo cambia de categoría (decisión 213).
      const revisar = primera
        ? { ...enOtraCategoria(propuesta, categoriaDe.get(hoja.id)!, categoriasDelPadron), ...filasARevisar(propuesta, auditoria, delPadron) }
        : hoja.resumen.revisar ?? {};
      const aplicadas = new Set(hoja.resumen.aplicadas ?? []);
      const pendientes = propuesta.filter((f) => !aplicadas.has(f.fila));
      const seguras = primera ? pendientes.filter((f) => revisar[f.fila] === undefined) : [];
      // Al confirmar, la organización decide todas las que quedan: las que no se aplicaron solas.
      const aDecidir = soloSeguras ? [] : pendientes.filter((f) => !seguras.includes(f));
      const decisiones = [
        ...seguras.map((f) => decisionSegura(hoja.id, f)),
        ...(decisionesDeRevision ?? []).filter((d) => d.hoja === hoja.id),
      ];
      const yaVinculados = propuesta.filter((f) => aplicadas.has(f.fila) && f.coincideCon !== null && revisar[f.fila] === undefined);
      return {
        hoja,
        revisar,
        aplicadas: [...aplicadas, ...seguras.map((f) => f.fila), ...aDecidir.map((f) => f.fila)],
        yaVinculados: yaVinculados.map((f) => f.coincideCon!),
        plan: planificarConfirmacion([...seguras, ...aDecidir], decisiones, idsJugadores),
      };
    });

    // Un jugador del padrón va en una sola categoría: no se vincula desde dos filas ni desde dos hojas,
    // tampoco con una que ya se aplicó.
    const vinculados = planes.flatMap((p) => [...p.yaVinculados, ...p.plan.vincular.map((v) => v.jugadorId)]);
    if (new Set(vinculados).size < vinculados.length) {
      throw new ErrorHttp(400, 'DATOS_INVALIDOS', { decisiones: 'Un mismo jugador está vinculado en dos filas' });
    }

    // Los torneos se crean con la última tanda: cuando ya no queda ninguna fila por aplicar.
    const filasTerminadas = planes.every((p) => p.aplicadas.length === (p.hoja.resumen.propuesta ?? []).length);
    const crearTorneos = torneos !== null && filasTerminadas;
    const delTorneo = crearTorneos ? hojasDeTorneos.filter((h) => torneos[String(h.id)]?.crear !== false) : [];

    // Un torneo detectado también trae su categoría y su torneo del calendario (decisión 011).
    const categoriaIds = await asegurarEnElCircuito(
      tx,
      'categoria',
      organizacionId,
      sinRepetir([...categoriaDe.values(), ...delTorneo.flatMap((h) => h.resumen.torneo?.categoria ?? [])]),
      // Una categoría que eligió la organización ya está en el circuito: no se crea (decisión 170).
    );
    const etapaIds = await asegurarEnElCircuito(
      tx,
      'etapa',
      organizacionId,
      sinRepetir([...hojas.flatMap((h) => etapasDe(h.resumen)), ...delTorneo.flatMap((h) => h.resumen.torneo?.etapa ?? [])]),
    );
    const conEtapa = (m: MovimientoAImportar) => {
      const etapaId = etapaIds.get(m.etapa.toLowerCase());
      if (etapaId === undefined) throw new ErrorHttp(409, 'ETAPA_NO_ENCONTRADA');
      return { etapaId, puntos: m.puntos, fecha: m.fecha, detalle: m.detalle };
    };

    // Una organización que importa puntos tiene un ranking: dejarlo apagado escondería lo que acaba
    // de cargar (decisión 098). Solo la primera vez que esta importación carga puntos: si después lo
    // apagaron, confirmar lo que quedaba no lo vuelve a encender.
    const hayPuntos = planes.some(({ plan }) => [...plan.crear, ...plan.vincular].some((j) => j.movimientos.length > 0));
    const yaCargoPuntos = (await tx.movimientoRanking.count({ where: { importacionId: id } })) > 0;
    if (hayPuntos && !yaCargoPuntos) await tx.organizacion.update({ where: { id: organizacionId }, data: { usaRanking: true } });

    const resultado: ResultadoConfirmacion = {
      creados: 0,
      vinculados: 0,
      excluidos: 0,
      movimientosCreados: 0,
      movimientosSalteados: 0,
      torneosCreados: 0,
    };

    for (const { hoja, revisar, aplicadas, plan } of planes) {
      const categoriaId = categoriaIds.get(categoriaDe.get(hoja.id)!.toLowerCase())!;
      resultado.creados += plan.crear.length;
      resultado.vinculados += plan.vincular.length;
      resultado.excluidos += plan.excluidos;

      // En secuencia: una transacción interactiva usa una sola conexión.
      const nuevos = [];
      for (const j of plan.crear) {
        const { id: jugadorId } = await tx.jugador.create({
          data: { organizacionId, categoriaId, nombre: j.nombre, apellido: j.apellido, importacionId: id },
          select: { id: true },
        });
        nuevos.push({ fila: j.fila, jugadorId, movimientos: j.movimientos });
      }
      // Un jugador juega en una sola categoría (decisión 213): el que se vincula desde otra pasa a la de la
      // planilla, y se le borran los puntos de la otra. Se guardan en el resumen para que deshacer los devuelva.
      const movidos: JugadorMovido[] = [];
      const deOtraCategoria = await tx.jugador.findMany({
        where: { id: { in: plan.vincular.map((v) => v.jugadorId) }, OR: [{ categoriaId: null }, { categoriaId: { not: categoriaId } }] },
        select: { id: true, categoriaId: true },
      });
      for (const j of deOtraCategoria) {
        const borrados =
          j.categoriaId === null ? [] : await tx.movimientoRanking.findMany({ where: { organizacionId, jugadorId: j.id, categoriaId: j.categoriaId } });
        if (borrados.length > 0) await tx.movimientoRanking.deleteMany({ where: { id: { in: borrados.map((m) => m.id) } } });
        await tx.jugador.update({ where: { id: j.id }, data: { categoriaId } });
        movidos.push({ jugadorId: j.id, categoriaId: j.categoriaId, movimientos: borrados.map((m) => ({ ...m, fecha: m.fecha.toISOString() })) });
      }

      // Qué jugador quedó en cada fila: se suma a lo de las tandas anteriores de la misma hoja.
      const jugadores = { ...hoja.resumen.jugadores };
      for (const v of plan.vincular) jugadores[v.fila] = { id: v.jugadorId, nuevo: false };
      for (const n of nuevos) jugadores[n.fila] = { id: n.jugadorId, nuevo: true };

      const existentes = await tx.movimientoRanking.findMany({
        where: { organizacionId, categoriaId, jugadorId: { in: plan.vincular.map((v) => v.jugadorId) } },
        select: { jugadorId: true, etapaId: true, puntos: true, fecha: true },
      });

      const aCrear: Prisma.MovimientoRankingCreateManyInput[] = [];
      for (const { jugadorId, movimientos } of [...plan.vincular, ...nuevos]) {
        const delJugador = existentes.filter((e) => e.jugadorId === jugadorId);
        for (const m of movimientos.map(conEtapa)) {
          if (yaExiste(m, delJugador)) {
            resultado.movimientosSalteados++;
            continue;
          }
          aCrear.push({ organizacionId, jugadorId, categoriaId, motivo: MotivoMovimiento.IMPORTACION_INICIAL, importacionId: id, ...m });
        }
      }
      resultado.movimientosCreados += (await tx.movimientoRanking.createMany({ data: aCrear })).count;

      // La categoría queda resuelta: la que se creó o se eligió al revisar ya existe en el circuito.
      await guardarResumen(tx, id, hoja, {
        ...hoja.resumen,
        categoriaId,
        categoriaNueva: null,
        revisar,
        aplicadas,
        jugadores,
        movidos: [...(hoja.resumen.movidos ?? []), ...movidos],
      });
    }

    // Los torneos, al final: ya están los jugadores, los puntos y las categorías de todo el lote.
    const creadas = new Set<number>();
    for (const hoja of delTorneo) {
      const creado = await crearTorneoEnCurso(
        tx,
        organizacionId,
        id,
        { hojaId: hoja.id, archivoNombre: hoja.archivoNombre, torneo: hoja.resumen.torneo! },
        torneos?.[String(hoja.id)],
      );
      if (!creado) continue;
      creadas.add(hoja.id);
      await guardarResumen(tx, id, hoja, { ...hoja.resumen, torneoId: creado.torneoId });
    }
    resultado.torneosCreados = creadas.size;

    const terminada = filasTerminadas && (hojasDeTorneos.length === 0 || crearTorneos);
    if (terminada || importacion.aplicadaEn === null) {
      await tx.importacionPadron.update({
        where: { id },
        data: {
          aplicadaEn: importacion.aplicadaEn ?? new Date(),
          ...(terminada ? { estado: EstadoProcesoIA.CONFIRMADO, confirmadaEn: new Date() } : {}),
        },
      });
    }
    if (terminada) {
      await tx.hojaImportacion.updateMany({
        where: { importacionId: id, estado: EstadoProcesoIA.PROCESADO, id: { in: [...hojas.map((h) => h.id), ...creadas] } },
        data: { estado: EstadoProcesoIA.CONFIRMADO },
      });
      // Un torneo que la organización dejó sin crear, o que ya existía, queda descartado.
      await tx.hojaImportacion.updateMany({
        where: { importacionId: id, estado: EstadoProcesoIA.PROCESADO, id: { in: hojasDeTorneos.map((h) => h.id).filter((hojaId) => !creadas.has(hojaId)) } },
        data: { estado: EstadoProcesoIA.DESCARTADO },
      });
    }

    return resultado;
  }, { timeout: 90_000 });
}

// Confirma lo que se crea en el circuito (o la categoría de una hoja que no la decía) y aplica las
// filas seguras. Es la única pregunta antes de importar (decisión 118).
export async function aplicarImportacion(slug: string, usuarioId: number, id: number, { categorias = {}, torneos }: DatosAplicarImportacion) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const importacion = await importacionDe(organizacionId, id);
  // Un lote que trae solo planillas de zonas no tiene nada que aplicar: se confirma.
  if (hojasDe(importacion).some(delRanking)) await aplicarEnUnaTransaccion(organizacionId, id, categorias, null, torneos ?? null);
  return vista(await importacionDe(organizacionId, id));
}

// Lee con IA una hoja que se salteó por parecer la misma planilla que otra del lote (decisión 167). Hace
// lo mismo que la subida con una hoja: la lee con las filas que se guardaron, la audita, la controla
// contra el resto del lote y aplica lo seguro (decisión 118). Solo mientras la importación se revisa.
export async function leerHojaSalteada(slug: string, usuarioId: number, id: number, hojaId: number) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const importacion = await importacionDe(organizacionId, id);
  if (importacion.estado !== EstadoProcesoIA.PROCESADO) throw new ErrorHttp(409, 'IMPORTACION_NO_PENDIENTE');
  const hojas = importacion.hojas.length > 0 ? hojasDe(importacion) : [];
  const hoja = hojas.find((h) => h.id === hojaId);
  if (!hoja) throw new ErrorHttp(404, 'HOJA_NO_ENCONTRADA');
  const filas = hoja.resumen.filasLeidas;
  if (hoja.estado !== EstadoProcesoIA.PENDIENTE || !hoja.resumen.igualA || !filas) throw new ErrorHttp(409, 'HOJA_NO_SALTEADA');

  // Como en la subida: antes de llamar al modelo, si se pasó un límite, 429 sin gastar nada (decisión 121).
  const usoId = await reservarUsoIA(organizacionId, usuarioId, 'IMPORTACION');
  const { padron, contexto } = await contextoDeLaIA(organizacionId);
  const procesada = await procesarUnaHoja(organizacionId, { archivo: { nombre: hoja.archivoNombre }, hoja: { nombre: hoja.hoja, filas } }, contexto, null);
  await registrarTokensIA(usoId, procesada.resumen.tokens ?? { entrada: 0, salida: 0 });
  const resumen = { ...procesada.resumen, aplicadas: [] as number[] };

  // Contra el resto del lote: un jugador que está también en otra hoja va a revisión (decisión 012).
  const lote: HojaDelLote[] = hojas.map((h) => (h.id === hojaId ? { id: h.id, archivoNombre: h.archivoNombre, hoja: h.hoja, resumen } : h));
  const nombreCategoria = new Map((await prisma.categoria.findMany({ where: { organizacionId }, select: { id: true, nombre: true } })).map((c) => [c.id, c.nombre]));
  const cambiadas = controlarLote(lote, nombreCategoria);
  // En las otras hojas, solo las filas que todavía no se aplicaron: lo aplicado no se toca.
  for (const otra of lote.filter((h) => h.id !== hojaId && cambiadas.has(h.id))) {
    const aplicadas = new Set(otra.resumen.aplicadas ?? []);
    const nuevas = filasARevisar(otra.resumen.propuesta ?? [], otra.resumen.auditoria ?? { globales: [], porFila: [] }, padron);
    otra.resumen.revisar = {
      ...Object.fromEntries(Object.entries(nuevas).filter(([fila]) => !aplicadas.has(Number(fila)))),
      ...Object.fromEntries(Object.entries(otra.resumen.revisar ?? {}).filter(([fila]) => aplicadas.has(Number(fila)))),
    };
  }
  let aplicarAhora = !resumen.error;
  if (!resumen.error) {
    resumen.revisar = filasARevisar(resumen.propuesta ?? [], resumen.auditoria ?? { globales: [], porFila: [] }, padron);
    // Si la importación ya se aplicó, la pregunta sobre lo que se crea en el circuito ya se hizo: lo que
    // esta hoja trae de nuevo no se crea solo, y sus filas van a revisión.
    const comoHoja: HojaLeida = { id: hoja.id, archivoNombre: hoja.archivoNombre, hoja: hoja.hoja, estado: EstadoProcesoIA.PROCESADO, resumen };
    if (importacion.aplicadaEn !== null && (await necesitaConfirmar(organizacionId, [comoHoja]))) {
      aplicarAhora = false;
      if (!resumen.categoriaId && !resumen.categoriaNueva) {
        resumen.error = 'No dice de qué categoría es. Importala por separado, eligiendo la categoría';
      } else {
        for (const f of resumen.propuesta ?? []) resumen.revisar[f.fila] ??= 'Trae una categoría o un torneo del calendario que el circuito todavía no tiene';
      }
    }
  }
  resumen.conteos ??= SIN_CONTEOS;

  await prisma.$transaction(async (tx) => {
    // Con el estado en la condición, una importación que se confirmó mientras la IA leía no se toca.
    const tomada = await tx.importacionPadron.updateMany({ where: { id, organizacionId, estado: EstadoProcesoIA.PROCESADO }, data: { estado: EstadoProcesoIA.PROCESADO } });
    if (tomada.count === 0) throw new ErrorHttp(409, 'IMPORTACION_NO_PENDIENTE');
    const leida = await tx.hojaImportacion.updateMany({
      where: { id: hojaId, importacionId: id, estado: EstadoProcesoIA.PENDIENTE },
      data: { estado: resumen.error ? EstadoProcesoIA.ERROR : EstadoProcesoIA.PROCESADO, resumen: resumen as Prisma.InputJsonValue, respuestaCruda: procesada.crudos ?? undefined },
    });
    if (leida.count === 0) throw new ErrorHttp(409, 'HOJA_NO_SALTEADA');
    for (const otra of lote.filter((h) => h.id !== hojaId && cambiadas.has(h.id))) {
      await tx.hojaImportacion.update({ where: { id: otra.id }, data: { resumen: otra.resumen as Prisma.InputJsonValue } });
    }
  });

  // Lo seguro se aplica solo, salvo que haya que preguntar algo sobre el circuito (decisión 118). Si
  // falla, queda para aplicar desde la revisión.
  if (aplicarAhora) {
    try {
      const ahora = await importacionDe(organizacionId, id);
      if (ahora.aplicadaEn !== null) {
        await aplicarEnUnaTransaccion(organizacionId, id, {}, null, null, hojaId);
      } else if (!(await necesitaConfirmar(organizacionId, hojasDe(ahora).filter(delRanking)))) {
        await aplicarEnUnaTransaccion(organizacionId, id, {}, null, null);
      }
    } catch (err) {
      console.error(err);
    }
  }
  return vista(await importacionDe(organizacionId, id));
}

// Aplica las decisiones de la organización sobre las filas a revisar, y si todavía no se aplicaron,
// también lo que se crea en el circuito y las filas seguras. La importación queda CONFIRMADO.
export async function confirmarImportacion(
  slug: string,
  usuarioId: number,
  id: number,
  { decisiones, categorias = {}, torneos = {} }: DatosConfirmarImportacion,
): Promise<ResultadoConfirmacion> {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const importacion = await importacionDe(organizacionId, id);
  // Un lote ya confirmado o sin nada que crear (planillas de zonas leídas con error) no cambia de estado.
  const hojas = hojasDe(importacion);
  const hayTorneos = hojas.some((h) => esDeZonas(h) && h.estado === EstadoProcesoIA.PROCESADO);
  if (!hojas.some(delRanking) && !hayTorneos) {
    return { creados: 0, vinculados: 0, excluidos: 0, movimientosCreados: 0, movimientosSalteados: 0, torneosCreados: 0 };
  }
  return aplicarEnUnaTransaccion(organizacionId, id, categorias, decisiones, torneos);
}

// Lo que se guarda al confirmar tarda unos segundos en escribirse: lo que se toca después de este margen
// ya es de la organización o de los jugadores.
const MARGEN_DE_LA_CONFIRMACION_MS = 5_000;

// Por qué un torneo importado ya tuvo actividad, o null si no (decisión 165). Cada consulta es una de las
// cosas que alguien hace con un torneo y que deshacer borraría sin avisar.
async function actividadDelTorneo(tx: Prisma.TransactionClient, torneoId: number, confirmadaEn: Date | null): Promise<string | null> {
  const torneo = await tx.torneo.findUniqueOrThrow({
    where: { id: torneoId },
    select: { estado: true, gruposCerrados: true, cerradoEn: true },
  });
  if (torneo.cerradoEn || torneo.estado === 'FINALIZADO') return 'ya está cerrado';
  if (torneo.gruposCerrados || torneo.estado !== 'GRUPOS_EN_CURSO') return 'ya se cerraron las zonas';

  const delTorneo = { torneoId };
  const despues = confirmadaEn ? { gt: new Date(confirmadaEn.getTime() + MARGEN_DE_LA_CONFIRMACION_MS) } : undefined;
  const [cuadro, coordinados, propuestos, eventos, cargados, pagos, puntos] = await Promise.all([
    tx.partido.count({ where: { ...delTorneo, fase: 'ELIMINATORIA' } }),
    tx.partido.count({
      where: { ...delTorneo, OR: [{ fechaAcordada: { not: null } }, { anotadaPorId: { not: null } }, { confirmadaPorId: { not: null } }, { reprogramaciones: { gt: 0 } }] },
    }),
    tx.resultadoPropuesto.count({ where: { partido: delTorneo } }),
    tx.eventoCoordinacion.count({ where: { partido: delTorneo } }),
    despues ? tx.partido.count({ where: { ...delTorneo, actualizadoEn: despues } }) : 0,
    tx.pago.count({ where: { inscripcion: delTorneo, OR: [{ medio: 'MERCADOPAGO' }, { monto: { gt: 0 } }] } }),
    tx.movimientoRanking.count({ where: delTorneo }),
  ]);
  if (cuadro > 0) return 'ya tiene partidos de cuadro';
  if (pagos > 0) return 'ya tiene pagos reales';
  if (puntos > 0) return 'ya dio puntos al ranking';
  if (propuestos > 0) return 'ya tiene resultados propuestos por jugadores';
  if (eventos > 0 || coordinados > 0) return 'ya tiene fechas coordinadas';
  if (cargados > 0) return 'ya tiene resultados cargados después de la importación';
  return null;
}

// Qué borra deshacer, sin escribir nada: los torneos que creó la importación y no tuvieron actividad se
// borran, los demás quedan con su motivo. Lo usan deshacer y su simulación, así dicen lo mismo.
type PlanDeDeshacer = {
  torneosBorrados: ResultadoDeshacer['torneosBorrados'];
  torneosQueQuedan: ResultadoDeshacer['torneosQueQuedan'];
  movimientosBorrados: number;
  jugadoresABorrar: number[];
  jugadoresQueQuedan: number;
  // Los que pasaron de categoría al vincularlos (decisión 213), en el orden en que se movieron.
  movidos: JugadorMovido[];
};

async function planDeDeshacer(
  tx: Prisma.TransactionClient,
  organizacionId: number,
  importacionId: number,
  confirmadaEn: Date | null,
): Promise<PlanDeDeshacer> {
  const movimientosBorrados = await tx.movimientoRanking.count({ where: { organizacionId, importacionId } });
  const torneos = await tx.torneo.findMany({
    where: { organizacionId, importacionId },
    orderBy: { id: 'asc' },
    select: { id: true, edicion: true, nombre: true, categoria: { select: { nombre: true } } },
  });
  const torneosBorrados: PlanDeDeshacer['torneosBorrados'] = [];
  const torneosQueQuedan: PlanDeDeshacer['torneosQueQuedan'] = [];
  for (const t of torneos) {
    const resumen = { id: t.id, nombre: t.edicion ?? t.nombre, categoria: t.categoria.nombre };
    const motivo = await actividadDelTorneo(tx, t.id, confirmadaEn);
    if (motivo) torneosQueQuedan.push({ ...resumen, motivo });
    else torneosBorrados.push(resumen);
  }

  // Los torneos se borran primero: un jugador que solo estaba en uno de ellos, o que solo tiene puntos de esta
  // importación, queda sin actividad. Esas inscripciones, partidos y movimientos no cuentan.
  const enOtroTorneo = { torneoId: { notIn: torneosBorrados.map((t) => t.id) } };
  const creados = await tx.jugador.findMany({
    where: { organizacionId, importacionId },
    select: {
      id: true,
      usuarioId: true,
      _count: {
        select: {
          inscripciones: { where: enOtroTorneo },
          partidosComoA: { where: enOtroTorneo },
          partidosComoB: { where: enOtroTorneo },
          movimientos: { where: { OR: [{ importacionId: null }, { importacionId: { not: importacionId } }] } },
        },
      },
    },
  });
  const sinActividad = creados.filter((j) => j.usuarioId === null && Object.values(j._count).every((n) => n === 0));
  const hojas = await tx.hojaImportacion.findMany({ where: { importacionId }, orderBy: { id: 'asc' }, select: { resumen: true } });
  const movidos = hojas.flatMap((h) => (h.resumen as Partial<ResumenHoja> | null)?.movidos ?? []);
  return {
    movidos,
    torneosBorrados,
    torneosQueQuedan,
    movimientosBorrados,
    jugadoresABorrar: sinActividad.map((j) => j.id),
    jugadoresQueQuedan: creados.length - sinActividad.length,
  };
}

const comoResultado = (plan: PlanDeDeshacer): ResultadoDeshacer => ({
  movimientosBorrados: plan.movimientosBorrados,
  torneosBorrados: plan.torneosBorrados,
  torneosQueQuedan: plan.torneosQueQuedan,
  jugadoresBorrados: plan.jugadoresABorrar.length,
  jugadoresQueQuedan: plan.jugadoresQueQuedan,
  jugadoresQueVuelven: plan.movidos.length,
});

// Como lo seguro se aplica sin que nadie lo mire, la importación entera se puede deshacer (decisión
// 118): borra sus movimientos, los torneos que creó sin actividad posterior (decisión 165) y los
// jugadores que creó, salvo los que ya tienen otra actividad (una cuenta, inscripciones, partidos o
// puntos de otro origen). Lo que se creó en el circuito queda: las categorías y los torneos del
// calendario se quitan desde Tu circuito.
export async function deshacerImportacion(slug: string, usuarioId: number, id: number): Promise<ResultadoDeshacer> {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  await importacionDe(organizacionId, id);

  return prisma.$transaction(async (tx) => {
    const tomada = await tx.importacionPadron.updateMany({
      where: { id, organizacionId, aplicadaEn: { not: null }, deshechaEn: null },
      data: { estado: EstadoProcesoIA.DESCARTADO, deshechaEn: new Date() },
    });
    if (tomada.count === 0) throw new ErrorHttp(409, 'IMPORTACION_NO_APLICADA');

    const importacion = await tx.importacionPadron.findUniqueOrThrow({ where: { id }, select: { confirmadaEn: true, aplicadaEn: true } });
    const plan = await planDeDeshacer(tx, organizacionId, id, importacion.confirmadaEn ?? importacion.aplicadaEn);
    await tx.movimientoRanking.deleteMany({ where: { organizacionId, importacionId: id } });
    // Inscripciones, partidos, sets y pagos se borran en cascada con el torneo.
    await tx.torneo.deleteMany({ where: { id: { in: plan.torneosBorrados.map((t) => t.id) } } });
    await tx.jugador.deleteMany({ where: { id: { in: plan.jugadoresABorrar } } });
    // Los que pasaron de categoría vuelven a la suya, con los puntos que se les borraron (decisión 213). Del
    // último al primero: si uno se movió dos veces, queda en la categoría que tenía antes de la importación.
    for (const { jugadorId, categoriaId, movimientos } of [...plan.movidos].reverse()) {
      // Si lo unieron con otro (decisión 187), ya no está: no hay a quién devolverle nada.
      const sigue = await tx.jugador.updateMany({ where: { id: jugadorId, organizacionId }, data: { categoriaId } });
      if (sigue.count === 0) continue;
      await tx.movimientoRanking.createMany({ data: movimientos.map((m) => ({ ...m, fecha: new Date(m.fecha) })), skipDuplicates: true });
    }
    return comoResultado(plan);
  });
}

// Lo que haría deshacer, sin hacerlo: la misma cuenta, sin escribir nada. La web lo muestra antes de
// confirmar (decisión 171).
export async function simularDeshacer(slug: string, usuarioId: number, id: number): Promise<ResultadoDeshacer> {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const importacion = await importacionDe(organizacionId, id);
  if (!importacion.aplicadaEn || importacion.deshechaEn) throw new ErrorHttp(409, 'IMPORTACION_NO_APLICADA');

  const plan = await prisma.$transaction((tx) =>
    planDeDeshacer(tx, organizacionId, id, importacion.confirmadaEn ?? importacion.aplicadaEn),
  );
  return comoResultado(plan);
}

type EstadoGuardado = { estado: EstadoProcesoIA; aplicadaEn: Date | null; confirmadaEn: Date | null; deshechaEn: Date | null };

function estadoDelHistorial(i: EstadoGuardado): ImportacionDelHistorial['estado'] {
  if (i.deshechaEn) return 'deshecha';
  if (i.estado === EstadoProcesoIA.ERROR) return 'con_error';
  if (i.estado === EstadoProcesoIA.DESCARTADO) return 'descartada';
  if (i.confirmadaEn || i.estado === EstadoProcesoIA.CONFIRMADO) return 'confirmada';
  if (i.aplicadaEn) return 'aplicada';
  return 'en_revision';
}

// Las últimas importaciones de la organización, para volver a una (decisión 171). Dice qué creó cada una
// y todavía existe, y en qué quedó.
export async function listarImportaciones(slug: string, usuarioId: number): Promise<ImportacionDelHistorial[]> {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const importaciones = await prisma.importacionPadron.findMany({
    where: { organizacionId },
    orderBy: [{ creadoEn: 'desc' }, { id: 'desc' }],
    take: 10,
    select: {
      id: true,
      creadoEn: true,
      archivoNombre: true,
      estado: true,
      aplicadaEn: true,
      confirmadaEn: true,
      deshechaEn: true,
      _count: { select: { jugadores: true, movimientos: true, torneos: true } },
    },
  });
  return importaciones.map((i) => ({
    id: i.id,
    creadoEn: i.creadoEn.toISOString(),
    archivoNombre: i.archivoNombre,
    estado: estadoDelHistorial(i),
    jugadores: i._count.jugadores,
    movimientos: i._count.movimientos,
    torneos: i._count.torneos,
  }));
}

// Se borran del historial solo las que no dejaron nada en el circuito: las aplicadas sin deshacer son las
// únicas que se pueden deshacer, y sin la fila no habría con qué (decisión 203). Lo que una deshecha no
// pudo borrar queda sin su referencia a ella (SetNull).
const sinEfectoEnElCircuito = { OR: [{ aplicadaEn: null }, { deshechaEn: { not: null } }] };

export async function borrarImportacion(slug: string, usuarioId: number, id: number) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  await importacionDe(organizacionId, id);
  const borradas = await prisma.importacionPadron.deleteMany({ where: { id, organizacionId, ...sinEfectoEnElCircuito } });
  if (borradas.count === 0) throw new ErrorHttp(409, 'IMPORTACION_CON_EFECTO');
}

export async function limpiarImportaciones(slug: string, usuarioId: number) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const borradas = await prisma.importacionPadron.deleteMany({ where: { organizacionId, ...sinEfectoEnElCircuito } });
  return { borradas: borradas.count };
}

export async function descartarImportacion(slug: string, usuarioId: number, id: number) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const importacion = await importacionDe(organizacionId, id);

  const descartable: EstadoProcesoIA[] = [EstadoProcesoIA.PROCESADO, EstadoProcesoIA.ERROR];
  // Con algo aplicado ya no se descarta: se deshace (decisión 118).
  if (importacion.aplicadaEn && !importacion.deshechaEn) throw new ErrorHttp(409, 'IMPORTACION_APLICADA');
  if (!descartable.includes(importacion.estado)) throw new ErrorHttp(409, 'IMPORTACION_NO_PENDIENTE');

  await prisma.importacionPadron.update({ where: { id: importacion.id }, data: { estado: EstadoProcesoIA.DESCARTADO } });
  return vista(await importacionDe(organizacionId, importacion.id));
}
