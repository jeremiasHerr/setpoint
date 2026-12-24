import {
  Cuadro,
  EstadoInscripcion,
  EstadoPartido,
  EstadoTorneo,
  FasePartido,
  type ModoInscripcion,
  ModoSede,
  type Prisma,
  type TerceroSet,
} from '@prisma/client';
import type {
  AvanceDelTorneo,
  Convocatoria,
  DatosConvocatoria,
  EstadoTorneo as ClaveEstado,
  QueSeEdita,
  ResumenConvocatoria,
} from '@setpoint/shared';
import { diaEnArgentina, hoy } from '../../lib/fechas';
import { organizacionAdministrada } from '../../lib/permisos';
import { prisma } from '../../lib/prisma';
import { ErrorHttp } from '../../middleware/errores';
import { finalDelCuadro } from '../competencia/cierre';
import { MINIMO_POR_ZONA } from '../competencia/sorteo';
import { avanceDelTorneo } from '../competencia/tablero';
import { avisarLugaresLiberados, promoverListaDeEspera } from '../inscripciones/lista-de-espera.service';
import { exigirCobroDisponible } from '../mercadopago/cuenta.service';
import { asignarSlugs } from './link-del-torneo';
import { queSeEdita } from './navegacion';

// Las claves del contrato son los valores de los enums de Prisma en minúscula.
const aEnum = <T extends string>(valor: string) => valor.toUpperCase() as T;
const aClave = <T extends string>(valor: string) => valor.toLowerCase() as T;

// 'AAAA-MM-DD' <-> DateTime a medianoche UTC, para que la fecha no se corra por zona horaria.
const aFecha = (dia: string | null) => (dia === null ? null : new Date(`${dia}T00:00:00.000Z`));
const aDia = (fecha: Date | null) => (fecha === null ? null : fecha.toISOString().slice(0, 10));

const CON_RELACIONES = {
  categoria: { select: { nombre: true, suelta: true } },
  etapa: { select: { nombre: true } },
  clubSede: { select: { nombre: true } },
} satisfies Prisma.TorneoInclude;

type TorneoConRelaciones = Prisma.TorneoGetPayload<{ include: typeof CON_RELACIONES }>;

// Los torneos de una convocatoria comparten `edicion`. El primero (menor id) la representa.
async function torneosDeLaConvocatoria(organizacionId: number, torneoId: number) {
  if (!Number.isInteger(torneoId)) throw new ErrorHttp(404, 'TORNEO_NO_ENCONTRADO');

  // El filtro por organización es el aislamiento: el id solo no alcanza.
  const torneo = await prisma.torneo.findFirst({
    where: { id: torneoId, organizacionId },
    select: { id: true, edicion: true },
  });
  if (!torneo) throw new ErrorHttp(404, 'TORNEO_NO_ENCONTRADO');

  return prisma.torneo.findMany({
    where: torneo.edicion === null ? { id: torneo.id } : { organizacionId, edicion: torneo.edicion },
    orderBy: { id: 'asc' },
    include: CON_RELACIONES,
  });
}

function aConvocatoria(torneos: TorneoConRelaciones[]): Convocatoria {
  // Todo lo que no es categoría ni cupo se guarda igual en los torneos de la convocatoria.
  const [t] = torneos;
  return {
    id: t.id,
    estado: aClave<ClaveEstado>(t.estado),
    queSeEdita: queSeEdita(torneos.map((x) => x.estado)),
    torneos: torneos.map((x) => ({ id: x.id, categoria: x.categoria.nombre, slugPublico: x.slugPublico })),

    nombre: t.nombre,
    descripcion: t.descripcion ?? '',
    suelto: t.categoria.suelta,
    etapa: t.etapa?.nombre ?? null,
    sumaAlRanking: t.sumaAlRanking,
    categorias: torneos.map((x) => ({ categoria: x.categoria.nombre, cupo: x.cupo })),

    precio: t.precio.toNumber(),
    modoInscripcion: aClave(t.modoInscripcion),
    tieneListaEspera: t.tieneListaEspera,
    horasReservaListaEspera: t.horasReservaListaEspera,
    cierreInscripcion: aDia(t.cierreInscripcion),
    fechaInicio: aDia(t.fechaInicio),

    cantidadGrupos: t.cantidadGrupos,
    jugadoresPorGrupo: t.jugadoresPorGrupo,
    clasificanPorGrupo: t.clasificanPorGrupo,
    tieneComplementaria: t.tieneComplementaria,
    completarCampeonato: t.completarCampeonato,

    setsPorPartido: t.setsPorPartido === 5 ? 5 : 3,
    puntoDeOro: t.puntoDeOro,
    terceroSet: aClave(t.terceroSet),
    gamesPorSet: t.gamesPorSet,
    puntosTieBreak: t.puntosTieBreak,
    puntosSuperTieBreak: t.puntosSuperTieBreak,

    plazoGruposDias: t.plazoGruposDias,
    plazoPorRondaDias: t.plazoPorRondaDias,
    reprogramacionesPermitidas: t.reprogramacionesPermitidas,
    horasAntelacionReprogramar: t.horasAntelacionReprogramar,

    sedeGrupos: aClave(t.sedeGrupos),
    sedeEliminatorias: aClave(t.sedeEliminatorias),
    clubSede: t.clubSede?.nombre ?? null,
  };
}

const buscar = (filas: { id: number; nombre: string }[], nombre: string) =>
  filas.find((f) => f.nombre.toLowerCase() === nombre.toLowerCase())?.id;

// Las de un torneo del circuito tienen que existir en Tu circuito. Las de un torneo suelto se
// escriben en el torneo: se reutiliza la suelta del mismo nombre o se crea, y nunca puede ser una
// del circuito, que lo ataría a su padrón y su ranking (decisión 089).
async function idsDeCategorias(
  tx: Prisma.TransactionClient,
  organizacionId: number,
  datos: DatosConvocatoria,
  categorias: { id: number; nombre: string; activa: boolean; suelta: boolean }[],
) {
  const ids: number[] = [];
  for (const { categoria } of datos.categorias) {
    const existente = categorias.find((c) => c.nombre.toLowerCase() === categoria.toLowerCase());

    if (!datos.suelto) {
      if (!existente || !existente.activa || existente.suelta) throw new ErrorHttp(400, 'CATEGORIA_NO_ENCONTRADA');
      ids.push(existente.id);
    } else if (existente) {
      if (!existente.suelta) throw new ErrorHttp(409, 'CATEGORIA_DEL_CIRCUITO', { categorias: 'Ya es una categoría de tu circuito: usá otro nombre' });
      ids.push(existente.id);
    } else {
      const creada = await tx.categoria.create({ data: { organizacionId, nombre: categoria, orden: 0, suelta: true }, select: { id: true } });
      ids.push(creada.id);
    }
  }
  return ids;
}

// Traduce los nombres que llegan (categorías, etapa, club) a ids de la organización. Va dentro de
// la transacción que guarda el torneo: las categorías de un torneo suelto se crean con él.
async function resolverNombres(tx: Prisma.TransactionClient, organizacionId: number, datos: DatosConvocatoria) {
  const organizacion = await tx.organizacion.findUniqueOrThrow({
    where: { id: organizacionId },
    select: {
      usaRanking: true,
      categorias: { select: { id: true, nombre: true, activa: true, suelta: true } },
      etapas: { where: { activa: true }, select: { id: true, nombre: true } },
      clubes: { select: { id: true, nombre: true } },
    },
  });

  const categoriaIds = await idsDeCategorias(tx, organizacionId, datos, organizacion.categorias);

  let etapaId: number | null = null;
  if (datos.etapa !== null) {
    // Sin ranking no hay casilleros que actualizar: el torneo es suelto sí o sí.
    if (!organizacion.usaRanking) throw new ErrorHttp(400, 'CIRCUITO_SIN_RANKING');
    etapaId = buscar(organizacion.etapas, datos.etapa) ?? null;
    if (etapaId === null) throw new ErrorHttp(400, 'ETAPA_NO_ENCONTRADA');
  }

  let clubSedeId: number | null = null;
  if (datos.clubSede !== null) {
    clubSedeId = buscar(organizacion.clubes, datos.clubSede) ?? null;
    if (clubSedeId === null) throw new ErrorHttp(400, 'CLUB_NO_ENCONTRADO');
  }

  return { categoriaIds, etapaId, clubSedeId };
}

// Columnas compartidas por todos los torneos de la convocatoria.
function columnasCompartidas(datos: DatosConvocatoria, etapaId: number | null, clubSedeId: number | null) {
  return {
    nombre: datos.nombre,
    // La edición agrupa los torneos de la convocatoria: es su nombre.
    edicion: datos.nombre,
    descripcion: datos.descripcion || null,
    etapaId,
    sumaAlRanking: datos.sumaAlRanking,
    clubSedeId,

    precio: datos.precio,
    modoInscripcion: aEnum<ModoInscripcion>(datos.modoInscripcion),
    tieneListaEspera: datos.tieneListaEspera,
    horasReservaListaEspera: datos.horasReservaListaEspera,
    cierreInscripcion: aFecha(datos.cierreInscripcion),
    fechaInicio: aFecha(datos.fechaInicio),

    cantidadGrupos: datos.cantidadGrupos,
    jugadoresPorGrupo: datos.jugadoresPorGrupo,
    clasificanPorGrupo: datos.clasificanPorGrupo,
    tieneComplementaria: datos.tieneComplementaria,
    completarCampeonato: datos.completarCampeonato,

    setsPorPartido: datos.setsPorPartido,
    puntoDeOro: datos.puntoDeOro,
    terceroSet: aEnum<TerceroSet>(datos.terceroSet),
    gamesPorSet: datos.gamesPorSet,
    puntosTieBreak: datos.puntosTieBreak,
    puntosSuperTieBreak: datos.puntosSuperTieBreak,

    plazoGruposDias: datos.plazoGruposDias,
    plazoPorRondaDias: datos.plazoPorRondaDias,
    reprogramacionesPermitidas: datos.reprogramacionesPermitidas,
    horasAntelacionReprogramar: datos.horasAntelacionReprogramar,

    sedeGrupos: aEnum<ModoSede>(datos.sedeGrupos),
    sedeEliminatorias: aEnum<ModoSede>(datos.sedeEliminatorias),
  } satisfies Partial<Prisma.TorneoUncheckedCreateInput>;
}

// El nombre identifica a la convocatoria dentro de la organización. `excepto` es la propia,
// para que guardarla sin cambiar el nombre no choque consigo misma.
async function verificarNombreLibre(organizacionId: number, nombre: string, excepto?: string) {
  if (excepto !== undefined && nombre.toLowerCase() === excepto.toLowerCase()) return;
  const otro = await prisma.torneo.findFirst({
    where: { organizacionId, edicion: { equals: nombre, mode: 'insensitive' } },
    select: { id: true },
  });
  if (otro) throw new ErrorHttp(409, 'NOMBRE_REPETIDO');
}

export async function obtenerConvocatoria(slug: string, usuarioId: number, torneoId: number) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  return aConvocatoria(await torneosDeLaConvocatoria(organizacionId, torneoId));
}

// Crea los torneos de la convocatoria, uno por categoría, dentro de la transacción de quien llama.
// Sin permisos ni chequeo del nombre: eso lo hace quien llama. Devuelve lo que pide `asignarSlugs`,
// para que quien publica en la misma transacción no tenga que volver a leerlos. `importacionId` es la
// importación que los crea, si es una.
export async function crearTorneosDeLaConvocatoria(
  tx: Prisma.TransactionClient,
  organizacionId: number,
  datos: DatosConvocatoria,
  importacionId?: number,
) {
  const { categoriaIds, etapaId, clubSedeId } = await resolverNombres(tx, organizacionId, datos);
  const compartidas = columnasCompartidas(datos, etapaId, clubSedeId);
  const creados = [];
  for (const [i, c] of datos.categorias.entries()) {
    creados.push(
      await tx.torneo.create({
        data: { ...compartidas, organizacionId, categoriaId: categoriaIds[i], cupo: c.cupo, importacionId },
        select: { id: true, organizacionId: true, nombre: true, edicion: true, slugPublico: true, categoria: { select: { nombre: true } } },
      }),
    );
  }
  return creados;
}

// Se crea en borrador: no es visible para los jugadores hasta que se publique.
export async function crearConvocatoria(slug: string, usuarioId: number, datos: DatosConvocatoria) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  await verificarNombreLibre(organizacionId, datos.nombre);

  const ids = await prisma.$transaction((tx) => crearTorneosDeLaConvocatoria(tx, organizacionId, datos));

  return obtenerConvocatoria(slug, usuarioId, Math.min(...ids.map((t) => t.id)));
}

export async function editarConvocatoria(slug: string, usuarioId: number, torneoId: number, datos: DatosConvocatoria) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const torneos = await torneosDeLaConvocatoria(organizacionId, torneoId);

  // La misma regla que decide si la navegación del torneo ofrece «Editar el torneo».
  const seEdita = queSeEdita(torneos.map((t) => t.estado));
  if (seEdita === null) throw new ErrorHttp(409, 'TORNEO_NO_EDITABLE');
  const publicado = torneos.every((t) => t.estado === EstadoTorneo.PUBLICADO);

  const [principal, ...resto] = torneos;
  await verificarNombreLibre(organizacionId, datos.nombre, principal.edicion ?? principal.nombre);

  if (seEdita !== 'completa') {
    await editarDespuesDelCierre(torneos, datos, seEdita);
    return obtenerConvocatoria(slug, usuarioId, principal.id);
  }

  if (publicado) {
    // Con la inscripción abierta, pasar a cobrar pide MercadoPago conectado, como publicar.
    if (principal.precio.toNumber() === 0) await exigirCobroDisponible(organizacionId, datos.precio);
    await editarPublicada(torneos, datos);
    return obtenerConvocatoria(slug, usuarioId, principal.id);
  }

  // En borrador los torneos no tienen inscripciones ni partidos: cambiar las categorías es
  // borrar los demás y recrearlos. El principal se conserva para que el id de la URL no cambie.
  await prisma.$transaction(async (tx) => {
    const { categoriaIds, etapaId, clubSedeId } = await resolverNombres(tx, organizacionId, datos);
    const compartidas = columnasCompartidas(datos, etapaId, clubSedeId);
    if (resto.length > 0) await tx.torneo.deleteMany({ where: { id: { in: resto.map((t) => t.id) } } });

    const [primera, ...demas] = datos.categorias;
    await tx.torneo.update({
      where: { id: principal.id },
      data: { ...compartidas, categoriaId: categoriaIds[0], cupo: primera.cupo },
    });

    for (const [i, c] of demas.entries()) {
      await tx.torneo.create({
        data: { ...compartidas, organizacionId, categoriaId: categoriaIds[i + 1], cupo: c.cupo },
      });
    }
  });

  return obtenerConvocatoria(slug, usuarioId, principal.id);
}

// Con la inscripción cerrada, lo demás ya se usó: las categorías y el cupo en las inscripciones,
// las zonas en el sorteo, el sistema de juego en los resultados, los plazos en la fecha límite de
// cada partido y el torneo del calendario en el ranking. Se guardan solo los campos que todavía se
// pueden cambiar, y el resto de lo que llega se ignora (decisión 215).
async function editarDespuesDelCierre(torneos: TorneoConRelaciones[], datos: DatosConvocatoria, seEdita: QueSeEdita) {
  // Sin resolver las categorías ni el torneo del calendario, que no cambian: solo el club.
  let clubSedeId: number | null = null;
  if (datos.clubSede !== null) {
    const clubes = await prisma.club.findMany({ where: { organizacionId: torneos[0].organizacionId }, select: { id: true, nombre: true } });
    clubSedeId = buscar(clubes, datos.clubSede) ?? null;
    if (clubSedeId === null) throw new ErrorHttp(400, 'CLUB_NO_ENCONTRADO');
  }
  const { nombre, edicion, descripcion, sedeGrupos, sedeEliminatorias, tieneComplementaria, completarCampeonato } =
    columnasCompartidas(datos, null, clubSedeId);
  const cuadros = seEdita === 'sin_cuadros' ? { tieneComplementaria, completarCampeonato } : {};

  const ids = torneos.map((t) => t.id);
  await prisma.$transaction(async (tx) => {
    await tx.torneo.updateMany({
      where: { id: { in: ids } },
      data: { nombre, edicion, descripcion, sedeGrupos, sedeEliminatorias, clubSedeId, ...cuadros },
    });
    const antes = torneos[0].clubSedeId;
    await llevarLaSedeALosPartidos(tx, ids, FasePartido.GRUPOS, { modo: torneos[0].sedeGrupos, clubId: antes }, { modo: sedeGrupos, clubId: clubSedeId });
    await llevarLaSedeALosPartidos(tx, ids, FasePartido.ELIMINATORIA, { modo: torneos[0].sedeEliminatorias, clubId: antes }, { modo: sedeEliminatorias, clubId: clubSedeId });
  });
}

const SIN_RESULTADO = [
  EstadoPartido.PENDIENTE_COORDINACION,
  EstadoPartido.ANOTADA,
  EstadoPartido.CONFIRMADA,
  EstadoPartido.VENCIDA,
];

type Sede = { modo: ModoSede; clubId: number | null };

// Cada partido guarda su club al armarse los cuadros o al anotar la fecha. Si después cambia la sede
// del torneo, los que ya se jugaron quedan con el suyo y los demás pasan a la nueva. Se compara con lo
// guardado porque la pantalla se guarda sola: cambiar el nombre no toca la sede de ningún partido.
async function llevarLaSedeALosPartidos(tx: Prisma.TransactionClient, torneoIds: number[], fase: FasePartido, antes: Sede, ahora: Sede) {
  const cambioDeModo = antes.modo !== ahora.modo;
  const pendientes = { torneoId: { in: torneoIds }, fase, estado: { in: SIN_RESULTADO } };

  if (ahora.modo === ModoSede.DESIGNADA) {
    // Designada y sin club todavía: lo que ya acordaron los jugadores no se borra por nada a cambio.
    if (cambioDeModo ? ahora.clubId === null : antes.clubId === ahora.clubId) return;
    await tx.partido.updateMany({
      // En las zonas, el club llega con la fecha; en los cuadros, desde que se arman.
      where: { ...pendientes, ...(fase === FasePartido.GRUPOS && { fechaAcordada: { not: null } }) },
      data: { clubId: ahora.clubId, canchaId: null, sedeTexto: null },
    });
  } else if (cambioDeModo) {
    // Pasó a libre: el que tiene fecha sigue donde estaba, y en los demás eligen los jugadores.
    await tx.partido.updateMany({ where: { ...pendientes, fechaAcordada: null }, data: { clubId: null, canchaId: null } });
  }
}

// Inscripciones que ocupan un lugar del cupo. La lista de espera no ocupa: espera uno.
const OCUPAN_CUPO = [EstadoInscripcion.PENDIENTE_PAGO, EstadoInscripcion.PAGADA];

// Con la inscripción abierta cada torneo puede tener inscripciones colgando: no se borra ni se
// recrea nada. Las categorías quedan fijas y cada fila se actualiza con el cupo de la suya.
async function editarPublicada(torneos: TorneoConRelaciones[], datos: DatosConvocatoria) {
  const cupoPorCategoria = new Map(datos.categorias.map((c) => [c.categoria.toLowerCase(), c.cupo]));
  const mismasCategorias =
    cupoPorCategoria.size === torneos.length &&
    torneos.every((t) => cupoPorCategoria.has(t.categoria.nombre.toLowerCase()));
  // Pasar de suelto a del circuito cambiaría quién se puede inscribir: queda fijo, como las categorías.
  if (!mismasCategorias || datos.suelto !== torneos[0].categoria.suelta) throw new ErrorHttp(409, 'CATEGORIAS_BLOQUEADAS');

  const ocupados = await prisma.inscripcion.groupBy({
    by: ['torneoId'],
    where: { torneoId: { in: torneos.map((t) => t.id) }, estado: { in: OCUPAN_CUPO } },
    _count: { _all: true },
  });
  const cupoDe = (t: TorneoConRelaciones) => cupoPorCategoria.get(t.categoria.nombre.toLowerCase())!;
  for (const t of torneos) {
    const inscriptos = ocupados.find((o) => o.torneoId === t.id)?._count._all ?? 0;
    if (cupoDe(t) < inscriptos) throw new ErrorHttp(409, 'CUPO_MENOR_A_INSCRIPTOS');
  }

  // Con las mismas categorías no se crea ninguna: no hace falta una transacción.
  const { etapaId, clubSedeId } = await resolverNombres(prisma, torneos[0].organizacionId, datos);
  const compartidas = columnasCompartidas(datos, etapaId, clubSedeId);

  // Con más cupo, los lugares nuevos son de la lista de espera, no del próximo que entre al link
  // (decisión 076).
  const liberados = await prisma.$transaction(async (tx) => {
    const todos = [];
    for (const t of torneos) {
      await tx.torneo.update({ where: { id: t.id }, data: { ...compartidas, cupo: cupoDe(t) } });
      todos.push(...(await promoverListaDeEspera(tx, t.id)));
    }
    return todos;
  });
  await avisarLugaresLiberados(liberados);
}

// Publicar abre la inscripción: el torneo se vuelve visible para los jugadores.
export async function publicarConvocatoria(slug: string, usuarioId: number, torneoId: number) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const torneos = await torneosDeLaConvocatoria(organizacionId, torneoId);
  if (torneos.some((t) => t.estado !== EstadoTorneo.BORRADOR)) throw new ErrorHttp(409, 'TORNEO_NO_EDITABLE');

  // El borrador puede guardarse sin fechas; publicarlo no. Los datos son iguales en todas las filas.
  const { cierreInscripcion, fechaInicio, suelto, etapa, sumaAlRanking } = aConvocatoria(torneos);
  const campos: Record<string, string> = {};
  // Con ranking, un torneo del circuito suma a un torneo del calendario, salvo que la organización
  // haya elegido que no sume (decisiones 207 y 216). El borrador se guarda sin elegirlo, como sin fechas.
  if (!suelto && sumaAlRanking && etapa === null) {
    const { usaRanking } = await prisma.organizacion.findUniqueOrThrow({
      where: { id: organizacionId },
      select: { usaRanking: true },
    });
    if (usaRanking) campos.etapa = 'Elegí a qué torneo del calendario suma';
  }
  if (cierreInscripcion === null) campos.cierreInscripcion = 'Elegí cuándo cierra la inscripción';
  else if (cierreInscripcion < hoy()) campos.cierreInscripcion = 'La inscripción no puede cerrar en una fecha pasada';
  if (fechaInicio === null) campos.fechaInicio = 'Elegí cuándo empieza el torneo';
  if (Object.keys(campos).length > 0) throw new ErrorHttp(400, 'DATOS_INCOMPLETOS', campos);
  // Sin MercadoPago conectado, solo se publican torneos gratis (decisión 137).
  await exigirCobroDisponible(organizacionId, torneos[0].precio.toNumber());

  await prisma.$transaction(async (tx) => {
    await tx.torneo.updateMany({
      where: { id: { in: torneos.map((t) => t.id) }, estado: EstadoTorneo.BORRADOR },
      data: { estado: EstadoTorneo.PUBLICADO },
    });
    // Desde que se publica, el link lleva el nombre del torneo (decisión 140).
    await asignarSlugs(tx, torneos, torneos.length > 1);
  });

  return obtenerConvocatoria(slug, usuarioId, torneos[0].id);
}

// Un torneo se puede borrar mientras no haya pasado nada que haga falta recordar (decisión 189):
// en borrador o con la inscripción abierta, sin pagos, sin partidos y sin puntos. Un pago pendiente
// también lo impide, porque MercadoPago puede acreditarlo después; la inscripción a mano no tiene
// preferencia pero sí su pago aprobado. Las reservas y solicitudes sin pago se borran con él.
const SE_PUEDE_BORRAR = {
  estado: { in: [EstadoTorneo.BORRADOR, EstadoTorneo.PUBLICADO] },
  inscripciones: { none: { OR: [{ estado: EstadoInscripcion.PAGADA }, { pago: { isNot: null } }] } },
  partidos: { none: {} },
  movimientos: { none: {} },
} satisfies Prisma.TorneoWhereInput;

// Las que siguen esperando algo y se pierden al borrar: el modal las nombra.
const ESPERANDO: EstadoInscripcion[] = [
  EstadoInscripcion.SOLICITADA,
  EstadoInscripcion.APROBADA,
  EstadoInscripcion.PENDIENTE_PAGO,
  EstadoInscripcion.EN_LISTA_ESPERA,
];

// Borra la categoría de la tarjeta. Un borrador es una sola tarjeta para toda la convocatoria, así
// que se borra entero; con la inscripción abierta, cada categoría tiene la suya y las demás quedan.
// La condición va en el mismo DELETE: si alguien pagó entre que se abrió el modal y el clic, no se
// borra nada.
export async function borrarTorneo(slug: string, usuarioId: number, torneoId: number) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const torneos = await torneosDeLaConvocatoria(organizacionId, torneoId);
  const ids = torneos.every((t) => t.estado === EstadoTorneo.BORRADOR) ? torneos.map((t) => t.id) : [torneoId];

  const { count } = await prisma.torneo.deleteMany({ where: { id: { in: ids }, organizacionId, ...SE_PUEDE_BORRAR } });
  if (count !== ids.length) throw new ErrorHttp(409, 'TORNEO_NO_BORRABLE');
}

// Desde el sorteo confirmado hasta el cierre: los que el inicio muestra en juego (decisión 080).
const EN_JUEGO: EstadoTorneo[] = [EstadoTorneo.ZONAS_GENERADAS, EstadoTorneo.GRUPOS_EN_CURSO, EstadoTorneo.ELIMINATORIAS];

const PARA_EL_INICIO = {
  id: true,
  torneoId: true,
  grupo: true,
  cuadro: true,
  ronda: true,
  estado: true,
  jugadorAId: true,
  jugadorBId: true,
  fechaLimite: true,
  fechaAcordada: true,
  ganador: { select: { nombre: true, apellido: true } },
} satisfies Prisma.PartidoSelect;

// Los partidos que necesita el inicio, por torneo, en una sola consulta: todos los de los torneos
// en juego, para su avance, y los del cuadro principal de los cerrados, para el campeón.
async function partidosParaElInicio(enJuego: number[], cerrados: number[]) {
  const porTorneo = new Map<number, Prisma.PartidoGetPayload<{ select: typeof PARA_EL_INICIO }>[]>();
  if (enJuego.length === 0 && cerrados.length === 0) return porTorneo;

  const partidos = await prisma.partido.findMany({
    where: {
      estado: { not: EstadoPartido.CANCELADA },
      OR: [{ torneoId: { in: enJuego } }, { torneoId: { in: cerrados }, cuadro: Cuadro.CAMPEONATO }],
    },
    select: PARA_EL_INICIO,
    orderBy: { id: 'asc' },
  });
  for (const p of partidos) porTorneo.set(p.torneoId, [...(porTorneo.get(p.torneoId) ?? []), p]);
  return porTorneo;
}

// Días de un 'AAAA-MM-DD' a otro. Los dos son días, sin hora: la cuenta en UTC es exacta.
const diasEntre = (desde: string, hasta: string) => Math.round((Date.parse(hasta) - Date.parse(desde)) / 86_400_000);

// Una fila por convocatoria, de la más nueva a la más vieja.
export async function listarConvocatorias(slug: string, usuarioId: number): Promise<ResumenConvocatoria[]> {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const torneos = await prisma.torneo.findMany({
    where: { organizacionId },
    orderBy: { id: 'asc' },
    include: {
      ...CON_RELACIONES,
      // Solo las pagadas: una reserva sin pagar todavía puede vencer.
      _count: { select: { inscripciones: { where: { estado: EstadoInscripcion.PAGADA } } } },
    },
  });

  // Mismo agrupamiento que torneosDeLaConvocatoria: por edición, o el torneo solo si no tiene.
  const porEdicion = new Map<string, typeof torneos>();
  for (const t of torneos) {
    const clave = t.edicion ?? `#${t.id}`;
    porEdicion.set(clave, [...(porEdicion.get(clave) ?? []), t]);
  }

  const partidos = await partidosParaElInicio(
    torneos.filter((t) => EN_JUEGO.includes(t.estado)).map((t) => t.id),
    torneos.filter((t) => t.estado === EstadoTorneo.FINALIZADO).map((t) => t.id),
  );
  const dia = hoy();
  // Con la misma condición que borrarTorneo, para que el tachito aparezca solo donde se puede.
  const [borrables, esperando] = await Promise.all([
    prisma.torneo.findMany({ where: { organizacionId, ...SE_PUEDE_BORRAR }, select: { id: true } }),
    prisma.inscripcion.groupBy({
      by: ['torneoId'],
      where: { torneo: { organizacionId, estado: { in: [EstadoTorneo.BORRADOR, EstadoTorneo.PUBLICADO] } }, estado: { in: ESPERANDO } },
      _count: true,
    }),
  ]);
  const sePuedeBorrar = new Set(borrables.map((t) => t.id));
  const esperandoPorTorneo = new Map(esperando.map((e) => [e.torneoId, e._count]));

  const avance =(t: (typeof torneos)[number]): AvanceDelTorneo | null =>
    EN_JUEGO.includes(t.estado)
      ? { fase: t.estado === EstadoTorneo.ELIMINATORIAS ? 'cuadros' : 'zonas', ...avanceDelTorneo(partidos.get(t.id) ?? [], dia, new Date()) }
      : null;
  const terminado = (t: (typeof torneos)[number]) =>
    t.estado === EstadoTorneo.FINALIZADO
      ? {
          cerradoEl: t.cerradoEn && diaEnArgentina(t.cerradoEn),
          campeon: finalDelCuadro(partidos.get(t.id) ?? [], Cuadro.CAMPEONATO)?.ganador ?? null,
        }
      : null;

  return [...porEdicion.values()]
    .map((grupo) => {
      const c = aConvocatoria(grupo);
      return {
        id: c.id,
        nombre: c.nombre,
        estado: c.estado,
        etapa: c.etapa,
        suelto: c.suelto,
        sePuedeEditar: c.queSeEdita !== null,
        torneos: grupo.map((t) => ({
          id: t.id,
          categoria: t.categoria.nombre,
          slugPublico: t.slugPublico,
          estado: aClave<ClaveEstado>(t.estado),
          cupo: t.cupo,
          inscriptos: t._count.inscripciones,
          minimoParaSortear: t.cantidadGrupos * MINIMO_POR_ZONA,
          avance: avance(t),
          terminado: terminado(t),
          sePuedeBorrar: sePuedeBorrar.has(t.id),
          esperando: esperandoPorTorneo.get(t.id) ?? 0,
        })),
        cierreInscripcion: c.cierreInscripcion,
        diasParaElCierre: c.cierreInscripcion === null ? null : diasEntre(dia, c.cierreInscripcion),
        fechaInicio: c.fechaInicio,
        precio: c.precio,
      };
    })
    .sort((a, b) => b.id - a.id);
}
