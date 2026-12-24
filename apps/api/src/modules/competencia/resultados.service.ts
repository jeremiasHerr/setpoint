import { EstadoPartido as EstadoPrisma, EstadoResultadoPropuesto, EstadoTorneo, FasePartido, type Prisma } from '@prisma/client';
import {
  ganadorDeLosSets,
  nombreCuadroConsuelo,
  resultadoDelTorneoSchema,
  type ClaveCuadro,
  type DatosResultado,
  type EstadoPartido,
  type PartidoConResultado,
  type PartidoDeLaLista,
  type PartidosDelTorneo,
  type SimulacionDeResultado,
  type SistemaDeJuego,
} from '@setpoint/shared';
import { organizacionAdministrada } from '../../lib/permisos';
import { prisma } from '../../lib/prisma';
import { ErrorHttp } from '../../middleware/errores';
import { camposConError } from '../../middleware/validar';
import { historialDeCoordinacion } from '../coordinacion/coordinacion';
import { correccionCambiaLosCuadros } from './cuadros';
import { recalcularPuntos } from './cierre.service';
import { avanzarGanador } from './cuadros.service';
import { simularZona } from './posiciones';
import { INCLUIR_ZONAS, inscriptosYPartidos } from './posiciones.service';

// Carga y corrección de resultados (F06). Los carga la organización (03-flujo-organizacion.md §10),
// o un jugador desde la app con la confirmación del rival (decisión 127, ver resultado-del-jugador).
// Las tablas de las zonas se calculan en cada consulta, así que guardar un resultado de zona ya
// las actualiza. Uno de cuadro, además, hace avanzar al ganador.

const jugador = { select: { id: true, nombre: true, apellido: true } } as const;

const DEL_TORNEO = {
  id: true,
  organizacion: { select: { nombreCuadroConsuelo: true } },
  nombre: true,
  edicion: true,
  estado: true,
  gruposCerrados: true,
  clasificanPorGrupo: true,
  tieneComplementaria: true,
  completarCampeonato: true,
  setsPorPartido: true,
  terceroSet: true,
  gamesPorSet: true,
  puntosTieBreak: true,
  puntosSuperTieBreak: true,
  categoria: { select: { nombre: true } },
} satisfies Prisma.TorneoSelect;

// Lo que se muestra de un partido en la lista para elegir cuál cargar.
export const DE_LA_LISTA = {
  id: true,
  fase: true,
  grupo: true,
  cuadro: true,
  ronda: true,
  ganadorId: true,
  estado: true,
  jugadorA: jugador,
  jugadorB: jugador,
  sets: {
    select: { gamesA: true, gamesB: true, tieBreakA: true, tieBreakB: true, esSuperTieBreak: true },
    orderBy: { numero: 'asc' },
  },
} satisfies Prisma.PartidoSelect;

const DEL_PARTIDO = {
  ...DE_LA_LISTA,
  torneoId: true,
  jugadorAId: true,
  jugadorBId: true,
  actualizadoEn: true,
} satisfies Prisma.PartidoSelect;

type Torneo = Prisma.TorneoGetPayload<{ select: typeof DEL_TORNEO }>;
type Partido = Prisma.PartidoGetPayload<{ select: typeof DEL_PARTIDO }>;

export async function torneoDeLaOrganizacion(organizacionId: number, torneoId: number) {
  if (!Number.isInteger(torneoId)) throw new ErrorHttp(404, 'TORNEO_NO_ENCONTRADO');
  // El filtro por organización es el aislamiento: el id solo no alcanza.
  const torneo = await prisma.torneo.findFirst({ where: { id: torneoId, organizacionId }, select: DEL_TORNEO });
  if (!torneo) throw new ErrorHttp(404, 'TORNEO_NO_ENCONTRADO');
  return torneo;
}

// Partido no tiene organizacionId: se busca dentro del torneo, que ya se buscó en la organización.
async function partidoDelTorneo(torneoId: number, partidoId: number) {
  if (!Number.isInteger(partidoId)) throw new ErrorHttp(404, 'PARTIDO_NO_ENCONTRADO');
  const partido = await prisma.partido.findFirst({ where: { id: partidoId, torneoId }, select: DEL_PARTIDO });
  if (!partido) throw new ErrorHttp(404, 'PARTIDO_NO_ENCONTRADO');
  return partido;
}

// Lo que mira la validación de un resultado, para poder validar uno sin tener el torneo cargado
// (la importación de un torneo en curso lo valida antes de crearlo).
export type TorneoParaValidar = Pick<Torneo, 'estado' | 'setsPorPartido' | 'terceroSet' | 'gamesPorSet' | 'puntosTieBreak' | 'puntosSuperTieBreak'>;
export type PartidoParaValidar = Pick<Partido, 'estado' | 'jugadorAId' | 'jugadorBId' | 'fase'>;

export const sistemaDeJuego = (torneo: TorneoParaValidar): SistemaDeJuego => ({
  setsPorPartido: torneo.setsPorPartido,
  terceroSet: torneo.terceroSet.toLowerCase() as SistemaDeJuego['terceroSet'],
  gamesPorSet: torneo.gamesPorSet,
  puntosTieBreak: torneo.puntosTieBreak,
  puntosSuperTieBreak: torneo.puntosSuperTieBreak,
});

export const nombreDelTorneo = (torneo: Torneo) => `${torneo.edicion ?? torneo.nombre} · ${torneo.categoria.nombre}`;

export function aPartidoDeLaLista(partido: Prisma.PartidoGetPayload<{ select: typeof DE_LA_LISTA }>): PartidoDeLaLista {
  const aJugador = (j: typeof partido.jugadorA) => j && { jugadorId: j.id, nombre: j.nombre, apellido: j.apellido };
  return {
    id: partido.id,
    fase: partido.fase === FasePartido.GRUPOS ? 'grupos' : 'eliminatoria',
    grupo: partido.grupo,
    cuadro: (partido.cuadro?.toLowerCase() ?? null) as ClaveCuadro | null,
    ronda: partido.ronda,
    jugadorA: aJugador(partido.jugadorA),
    jugadorB: aJugador(partido.jugadorB),
    estado: partido.estado.toLowerCase() as EstadoPartido,
    ganadorId: partido.ganadorId,
    sets: partido.sets,
  };
}

// Rondas del cuadro del partido: la última es la final. null en la fase de grupos.
async function rondasDelCuadro(partido: Partido) {
  if (partido.cuadro === null) return null;
  const { _max } = await prisma.partido.aggregate({
    where: { torneoId: partido.torneoId, cuadro: partido.cuadro },
    _max: { ronda: true },
  });
  return _max.ronda;
}

// EventoCoordinacion guarda el id del club, sin relación: el nombre se busca aparte.
async function coordinacionDelPartido({ id, jugadorAId, jugadorBId }: Partido) {
  const eventos = await prisma.eventoCoordinacion.findMany({ where: { partidoId: id }, orderBy: { id: 'asc' } });
  if (eventos.length === 0) return [];
  const [jugadores, clubes] = await Promise.all([
    prisma.jugador.findMany({
      where: { id: { in: [jugadorAId, jugadorBId].filter((j) => j !== null) } },
      select: { id: true, usuarioId: true },
    }),
    prisma.club.findMany({
      where: { id: { in: eventos.flatMap((e) => e.clubId ?? []) } },
      select: { id: true, nombre: true },
    }),
  ]);
  const cuentaDe = (jugadorId: number | null) => jugadores.find((j) => j.id === jugadorId)?.usuarioId ?? null;
  return historialDeCoordinacion(
    eventos.map((e) => ({ ...e, sede: clubes.find((c) => c.id === e.clubId)?.nombre ?? e.sedeTexto })),
    cuentaDe(jugadorAId),
    cuentaDe(jugadorBId),
  );
}

async function aPartidoConResultado(torneo: Torneo, partido: Partido): Promise<PartidoConResultado> {
  return {
    ...aPartidoDeLaLista(partido),
    torneoId: partido.torneoId,
    nombre: nombreDelTorneo(torneo),
    nombreCuadroConsuelo: nombreCuadroConsuelo(torneo.organizacion.nombreCuadroConsuelo),
    rondas: await rondasDelCuadro(partido),
    sistema: sistemaDeJuego(torneo),
    coordinacion: await coordinacionDelPartido(partido),
  };
}

// Los partidos del torneo, para elegir cuál cargar (decisión 031). Los enums se ordenan como
// están declarados: primero las zonas, y Campeonato antes que el cuadro consuelo.
export async function listarPartidos(slug: string, usuarioId: number, torneoId: number): Promise<PartidosDelTorneo> {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const torneo = await torneoDeLaOrganizacion(organizacionId, torneoId);
  const partidos = await prisma.partido.findMany({
    where: { torneoId: torneo.id },
    orderBy: [{ fase: 'asc' }, { grupo: 'asc' }, { cuadro: 'asc' }, { ronda: 'asc' }, { ordenEnRonda: 'asc' }, { id: 'asc' }],
    select: DE_LA_LISTA,
  });
  return {
    torneoId: torneo.id,
    nombre: nombreDelTorneo(torneo),
    nombreCuadroConsuelo: nombreCuadroConsuelo(torneo.organizacion.nombreCuadroConsuelo),
    partidos: partidos.map(aPartidoDeLaLista) };
}

// Un partido con su resultado y el sistema de juego del torneo: lo que hace falta para cargarlo o corregirlo.
export async function obtenerPartido(slug: string, usuarioId: number, torneoId: number, partidoId: number) {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const torneo = await torneoDeLaOrganizacion(organizacionId, torneoId);
  return aPartidoConResultado(torneo, await partidoDelTorneo(torneo.id, partidoId));
}

const ESTADO_DEL_RESULTADO = {
  jugado: EstadoPrisma.JUGADA,
  walkover: EstadoPrisma.WALKOVER,
  abandono: EstadoPrisma.ABANDONO,
  doble_walkover: EstadoPrisma.DOBLE_WALKOVER,
} as const;

// El ganador de un partido jugado sale de los sets. El del W.O. y el del abandono lo indica la
// organización: es quien estuvo para jugar o quien siguió.
function ganadorDelResultado(resultado: DatosResultado, jugadorAId: number, jugadorBId: number) {
  // En el doble W.O. no ganó nadie (decisión 135).
  if (resultado.tipo === 'doble_walkover') return null;
  if (resultado.tipo === 'jugado') return ganadorDeLosSets(resultado.sets) === 'A' ? jugadorAId : jugadorBId;
  if (resultado.ganadorId !== jugadorAId && resultado.ganadorId !== jugadorBId) {
    throw new ErrorHttp(400, 'DATOS_INVALIDOS', { ganadorId: 'Tiene que ser uno de los dos jugadores del partido' });
  }
  return resultado.ganadorId;
}

// Las zonas como las lee la tabla de posiciones, para comparar el resultado nuevo con lo que hay.
async function zonasDelTorneo(torneo: Torneo) {
  const conZonas = await prisma.torneo.findUniqueOrThrow({ where: { id: torneo.id }, include: INCLUIR_ZONAS });
  return inscriptosYPartidos(conZonas);
}

type ResultadoAGuardar = ReturnType<typeof resultadoAGuardar>;

// El resultado validado contra el torneo, como se guardaría: lo usan la carga y la simulación,
// así que la vista previa rechaza lo mismo que el guardado.
export function resultadoAGuardar(torneo: TorneoParaValidar, partido: PartidoParaValidar, datos: DatosResultado) {
  // Con el torneo cerrado se puede corregir: los puntos se recalculan al guardar (decisión 055).
  if (torneo.estado === EstadoTorneo.CANCELADO) throw new ErrorHttp(409, 'TORNEO_CANCELADO');
  if (partido.estado === EstadoPrisma.CANCELADA) throw new ErrorHttp(409, 'PARTIDO_CANCELADO');
  const { jugadorAId, jugadorBId } = partido;
  // En un cuadro, el partido espera a que llegue el ganador del anterior.
  if (jugadorAId === null || jugadorBId === null) throw new ErrorHttp(409, 'PARTIDO_SIN_JUGADORES');

  // En un cuadro alguien tiene que avanzar: el doble W.O. es solo de las zonas (decisión 135).
  if (datos.tipo === 'doble_walkover' && partido.fase !== FasePartido.GRUPOS) throw new ErrorHttp(409, 'DOBLE_WALKOVER_EN_CUADRO');

  const validado = resultadoDelTorneoSchema(sistemaDeJuego(torneo)).safeParse(datos);
  if (!validado.success) throw new ErrorHttp(400, 'DATOS_INVALIDOS', camposConError(validado.error));
  const resultado = validado.data;

  return {
    jugadorAId,
    jugadorBId,
    estado: ESTADO_DEL_RESULTADO[resultado.tipo],
    ganadorId: ganadorDelResultado(resultado, jugadorAId, jugadorBId),
    // El W.O. y el abandono no guardan sets: cuentan 6-0 6-0 al calcular (decisiones 016 y 059).
    sets: resultado.tipo === 'jugado' ? resultado.sets : [],
  };
}

// Reemplaza los sets de un partido por estos.
async function escribirSets(tx: Prisma.TransactionClient, partidoId: number, sets: ResultadoAGuardar['sets']) {
  await tx.setPartido.deleteMany({ where: { partidoId } });
  if (sets.length > 0) {
    await tx.setPartido.createMany({ data: sets.map((set, i) => ({ partidoId, numero: i + 1, ...set })) });
  }
}

// Escribe el resultado ya validado de un partido (lo que devuelve `resultadoAGuardar`): estado,
// ganador y sets, juntos. Sin control de concurrencia, cuadro ni puntos: eso es de quien llama.
export async function guardarResultadoDelPartido(
  tx: Prisma.TransactionClient,
  partidoId: number,
  { estado, ganadorId, sets }: Pick<ResultadoAGuardar, 'estado' | 'ganadorId' | 'sets'>,
) {
  await tx.partido.update({ where: { id: partidoId }, data: { estado, ganadorId } });
  await escribirSets(tx, partidoId, sets);
}

// Cómo quedaría la zona con el resultado, sin guardar nada (decisión 032). Con las mismas
// funciones que GET .../posiciones y con las mismas validaciones que el guardado.
export async function simularResultado(
  slug: string,
  usuarioId: number,
  torneoId: number,
  partidoId: number,
  datos: DatosResultado,
): Promise<SimulacionDeResultado> {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  const torneo = await torneoDeLaOrganizacion(organizacionId, torneoId);
  const partido = await partidoDelTorneo(torneo.id, partidoId);
  const resultado = resultadoAGuardar(torneo, partido, datos);

  const sinZona = { zona: null, zonasCerradas: torneo.gruposCerrados, cambiaLosCuadros: false };
  if (partido.fase !== FasePartido.GRUPOS) return sinZona;

  const { inscriptos, partidos } = await zonasDelTorneo(torneo);
  const nuevo = { ...resultado, grupo: partido.grupo! };
  return {
    ...sinZona,
    zona: simularZona(inscriptos, partidos, torneo, nuevo),
    cambiaLosCuadros: torneo.gruposCerrados && correccionCambiaLosCuadros(inscriptos, partidos, torneo, nuevo),
  };
}

// Guarda el resultado de un partido o lo corrige: reemplaza el que tenga. El ganador lo calcula
// la API, nunca lo manda el cliente salvo en un W.O. o un abandono.
export async function guardarResultado(
  slug: string,
  usuarioId: number,
  torneoId: number,
  partidoId: number,
  datos: DatosResultado,
): Promise<PartidoConResultado> {
  const organizacionId = await organizacionAdministrada(slug, usuarioId);
  return aplicarResultado(organizacionId, torneoId, partidoId, datos);
}

// Lo que hace un resultado que cuenta, lo cargue la organización o lo confirme el rival
// (decisión 127): valida, guarda los sets, avanza el cuadro y recalcula los puntos. Quien llama ya
// comprobó el permiso. `enLaTransaccion` corre junto con el guardado: si falla, no se guarda nada.
// Los resultados que cargaron los jugadores y seguían pendientes quedan reemplazados.
export async function aplicarResultado(
  organizacionId: number,
  torneoId: number,
  partidoId: number,
  datos: DatosResultado,
  enLaTransaccion?: (tx: Prisma.TransactionClient) => Promise<void>,
): Promise<PartidoConResultado> {
  const torneo = await torneoDeLaOrganizacion(organizacionId, torneoId);
  const partido = await partidoDelTorneo(torneo.id, partidoId);
  const resultado = resultadoAGuardar(torneo, partido, datos);
  const { estado, ganadorId, sets } = resultado;

  // Con las zonas cerradas, un resultado de zona se corrige solo si los cuadros que se armaron
  // con esas tablas no cambian (decisión 028).
  const deZona = partido.fase === FasePartido.GRUPOS;
  if (deZona && torneo.gruposCerrados) {
    const { inscriptos, partidos } = await zonasDelTorneo(torneo);
    if (correccionCambiaLosCuadros(inscriptos, partidos, torneo, { ...resultado, grupo: partido.grupo! })) {
      throw new ErrorHttp(409, 'CORRECCION_CAMBIA_LOS_CUADROS');
    }
  }

  await prisma.$transaction(async (tx) => {
    // Con las zonas como condición: si se cerraron mientras tanto, esta carga no se comparó con los cuadros.
    const torneoSinCambios = await tx.torneo.updateMany({
      where: { id: torneo.id, gruposCerrados: torneo.gruposCerrados, estado: { not: EstadoTorneo.CANCELADO } },
      data: { actualizadoEn: new Date() },
    });
    // Con la última modificación como condición, dos correcciones simultáneas no se pisan.
    const partidoSinCambios = await tx.partido.updateMany({
      where: { id: partido.id, actualizadoEn: partido.actualizadoEn },
      data: { estado, ganadorId },
    });
    if (torneoSinCambios.count === 0 || partidoSinCambios.count === 0) throw new ErrorHttp(409, 'RESULTADO_DESACTUALIZADO');

    // El que se confirma se marca primero; los demás pendientes ya no hacen falta.
    await enLaTransaccion?.(tx);
    await tx.resultadoPropuesto.updateMany({
      where: { partidoId: partido.id, estado: EstadoResultadoPropuesto.PENDIENTE },
      data: { estado: EstadoResultadoPropuesto.REEMPLAZADO, resueltoEn: new Date() },
    });

    // Los sets y el ganador se escriben juntos: Partido.ganadorId es una redundancia de los sets.
    await escribirSets(tx, partido.id, sets);

    // Si el ganador es el mismo, el cuadro queda como estaba.
    if (!deZona && ganadorId !== partido.ganadorId) await avanzarGanador(tx, partido.id);

    // Con el torneo cerrado, quien cambió de instancia cambia de puntos. Se lee el estado en la
    // transacción: si el cierre llegó mientras tanto, esta corrección esperó al torneo y lo ve cerrado.
    await recalcularPuntos(tx, organizacionId, torneo.id);
  });

  return aPartidoConResultado(torneo, await partidoDelTorneo(torneo.id, partido.id));
}
