// Crea, dentro de la transacción de la importación, el torneo de una planilla de zonas: el torneo ya en
// la fase de grupos, con su sorteo confirmado, sus inscripciones pagadas por fuera, sus partidos y los
// resultados que trae la planilla. Desde ahí sigue el flujo normal: tablero, cierre de zonas y cuadros.
// Si algo falla, falla la transacción entera: no queda nada del lote.
import { EstadoTorneo, ModoSorteo, type Prisma } from '@prisma/client';
import { convocatoriaSchema, jugadoresPorGrupoDeLasZonas, type ConfigDelTorneo } from '@setpoint/shared';
import { hoy } from '../../../lib/fechas';
import { DEL_PADRON_ACTIVOS } from '../../../lib/padron';
import { ErrorHttp } from '../../../middleware/errores';
import { confirmarZonas } from '../../competencia/sorteo.service';
import { guardarResultadoDelPartido, resultadoAGuardar } from '../../competencia/resultados.service';
import { registrarInscripcionPagada } from '../../inscripciones/inscripciones.service';
import { puntosVigentes } from '../../ranking/ranking';
import { asignarSlugs } from '../../torneos/link-del-torneo';
import { crearTorneosDeLaConvocatoria } from '../../torneos/torneos.service';
import {
  armarZonas,
  claveDeJugador,
  darVuelta,
  setsDelAbandonoDesde,
  edicionDelTorneo,
  emparejar,
  impedimentoDelTorneo,
  planificarPartidos,
  resolverValores,
  sembrar,
  terceroSetDelTorneo,
  valoresPorDefecto,
  type PersonaDelPadron,
} from './torneo-en-curso';
import type { TorneoLeido } from './procesar-zonas';

export type TorneoCreado = { torneoId: number; nombre: string; inscriptos: number; partidos: number; conResultado: number };

const DIA_EN_MS = 86_400_000;
const aFecha = (dia: string) => new Date(`${dia}T00:00:00.000Z`);
const sumarDias = (dia: string, dias: number) => new Date(aFecha(dia).getTime() + dias * DIA_EN_MS).toISOString().slice(0, 10);

// Un torneo detectado con la hoja de la que sale.
export type TorneoDeLaHoja = { hojaId: number; archivoNombre: string; torneo: TorneoLeido };

// Crea el torneo, o devuelve null si ya existe uno con esa edición y esa categoría (confirmar no lo
// crea). Quien llama ya aseguró en el circuito la categoría y el torneo del calendario. Lo que la
// organización tiene que elegir y falta (a quién corresponde un jugador, hasta cuándo se juegan las
// zonas) es un error de campo, como el de cualquier formulario.
export async function crearTorneoEnCurso(
  tx: Prisma.TransactionClient,
  organizacionId: number,
  importacionId: number,
  { hojaId, archivoNombre, torneo }: TorneoDeLaHoja,
  config: ConfigDelTorneo | undefined,
): Promise<TorneoCreado | null> {
  const prefijo = `torneos.${hojaId}`;
  const edicion = edicionDelTorneo(torneo, archivoNombre);

  // La que dice la planilla, o la que eligió la organización cuando no la dice (decisión 170).
  const elegidaAMano = !torneo.categoria && !!config?.categoria;
  const nombreDeCategoria = (torneo.categoria ?? config?.categoria)?.trim() || null;
  const nombreDeEtapa = (torneo.etapa ?? config?.etapa)?.trim() || null;
  if (!nombreDeCategoria) throw new ErrorHttp(400, 'DATOS_INVALIDOS', { [`${prefijo}.categoria`]: 'Elegí la categoría' });
  const categoria = await tx.categoria.findFirst({
    where: { organizacionId, activa: true, suelta: false, nombre: { equals: nombreDeCategoria, mode: 'insensitive' } },
    select: { id: true, nombre: true },
  });
  if (categoria) {
    const existente = await tx.torneo.findFirst({
      where: { organizacionId, categoriaId: categoria.id, edicion: { equals: edicion, mode: 'insensitive' } },
      select: { id: true },
    });
    // Si la planilla trae la categoría, confirmar lo deja afuera sin frenar al resto. Si la eligió la
    // organización a mano, pidió crear algo que ya existe: es un error.
    if (existente && !elegidaAMano) return null;
    if (existente) throw new ErrorHttp(409, 'TORNEO_NO_SE_PUEDE_CREAR', { [prefijo]: `Ya existe ${edicion} · ${categoria.nombre}` });
  }
  const impedimento = impedimentoDelTorneo(torneo, null) ?? (categoria ? null : 'La categoría no está en el circuito');
  if (impedimento || !categoria) throw new ErrorHttp(409, 'TORNEO_NO_SE_PUEDE_CREAR', { [prefijo]: impedimento ?? 'No se puede crear el torneo' });

  const valores = resolverValores(valoresPorDefecto(torneo), config);
  const organizacion = await tx.organizacion.findUniqueOrThrow({ where: { id: organizacionId }, select: { usaRanking: true } });

  // --- Los jugadores: los del padrón (con los que acaba de crear el ranking del lote), o nuevos ---
  const padron: (PersonaDelPadron & { id: number })[] = (
    await tx.jugador.findMany({
      where: { organizacionId, ...DEL_PADRON_ACTIVOS },
      select: { id: true, nombre: true, apellido: true, categoria: { select: { nombre: true } } },
    })
  ).map((j) => ({ id: j.id, nombre: j.nombre, apellido: j.apellido, categoria: j.categoria?.nombre ?? null }));

  const faltan: Record<string, string> = {};
  const idsPorZona: number[][] = [];
  for (const [z, zona] of torneo.zonas.entries()) {
    const ids: number[] = [];
    for (const [f, jugador] of zona.jugadores.entries()) {
      const clave = claveDeJugador(z, f);
      const emparejado = emparejar(jugador.enLaPlanilla, padron);
      const eleccion = config?.jugadores[clave];
      let id: number | null = null;
      if (emparejado.tipo === 'vincular') id = emparejado.jugadorId;
      else if (emparejado.tipo === 'revisar' && eleccion === undefined) faltan[`${prefijo}.jugadores.${clave}`] = `Elegí a quién corresponde ${jugador.enLaPlanilla}`;
      else if (emparejado.tipo === 'revisar' && typeof eleccion === 'number') {
        if (!emparejado.candidatos.some((c) => c.id === eleccion)) faltan[`${prefijo}.jugadores.${clave}`] = `Elegí a quién corresponde ${jugador.enLaPlanilla}`;
        else id = eleccion;
      }
      if (id === null && !faltan[`${prefijo}.jugadores.${clave}`]) {
        // Nuevo: con el nombre y el apellido que separó el modelo, en la categoría del torneo.
        const apellido = jugador.apellido.trim() || jugador.enLaPlanilla;
        const creado = await tx.jugador.create({
          data: { organizacionId, categoriaId: categoria.id, nombre: jugador.nombre.trim(), apellido, importacionId },
          select: { id: true },
        });
        padron.push({ id: creado.id, nombre: jugador.nombre.trim(), apellido, categoria: categoria.nombre });
        id = creado.id;
      }
      ids.push(id ?? 0);
    }
    idsPorZona.push(ids);
  }
  if (Object.keys(faltan).length > 0) throw new ErrorHttp(400, 'DATOS_INVALIDOS', faltan);

  const todos = idsPorZona.flat();
  if (new Set(todos).size < todos.length) {
    throw new ErrorHttp(400, 'DATOS_INVALIDOS', { [prefijo]: 'Dos jugadores de la planilla quedaron como el mismo jugador del padrón' });
  }

  // --- La siembra: el ranking vigente de la categoría, ya con los puntos que cargó este lote ---
  const movimientos = organizacion.usaRanking
    ? await tx.movimientoRanking.findMany({
        where: { organizacionId, categoriaId: categoria.id, jugadorId: { in: todos } },
        select: { id: true, jugadorId: true, etapaId: true, puntos: true, fecha: true },
      })
    : [];
  const puntos = puntosVigentes(movimientos);
  const siembra = sembrar(todos.map((jugadorId) => ({ jugadorId, puntos: puntos.get(jugadorId) ?? 0 })), Math.random);
  const zonas = armarZonas(torneo.zonas.map((z, i) => ({ letra: z.letra, jugadorIds: idsPorZona[i] })), siembra);

  // --- Los partidos: con resultado los que la planilla trae y pasan las reglas, sin resultado el resto ---
  const terceroSet = terceroSetDelTorneo(torneo);
  const planificados = planificarPartidos(torneo, (z, f) => idsPorZona[z][f], terceroSet);
  const sinResultado = planificados.filter((p) => p.resultado === null).length;

  // La fecha que queda es la de los partidos sin resultado: sin ellos no hace falta.
  if (sinResultado > 0) {
    if (!valores.zonasHasta) faltan[`${prefijo}.zonasHasta`] = 'Elegí hasta cuándo se juegan las zonas';
    else if (valores.zonasHasta < hoy()) faltan[`${prefijo}.zonasHasta`] = 'Elegí una fecha de hoy en adelante';
  }
  if (Object.keys(faltan).length > 0) throw new ErrorHttp(400, 'DATOS_INVALIDOS', faltan);

  // El cronograma de las zonas termina el día que dice la planilla: arrancaron el plazo antes.
  const fechaInicio = valores.zonasHasta ? sumarDias(valores.zonasHasta, -(valores.plazoGruposDias - 1)) : null;

  // --- El torneo ---
  const datos = convocatoriaSchema.safeParse({
    nombre: edicion,
    suelto: false,
    etapa: organizacion.usaRanking ? nombreDeEtapa : null,
    categorias: [{ categoria: categoria.nombre, cupo: Math.max(todos.length, 2) }],
    cantidadGrupos: torneo.zonas.length,
    // El de la zona más grande de la planilla: las más chicas son zonas que no se llenaron (decisión 180).
    jugadoresPorGrupo: jugadoresPorGrupoDeLasZonas(torneo.zonas.map((z) => z.jugadores.length)),
    clasificanPorGrupo: valores.clasificanPorGrupo,
    tieneComplementaria: valores.tieneComplementaria,
    completarCampeonato: valores.completarCampeonato,
    terceroSet: terceroSet === 'SUPER_TIEBREAK' ? 'super_tiebreak' : 'set_completo',
    plazoGruposDias: valores.plazoGruposDias,
    plazoPorRondaDias: valores.plazoPorRondaDias,
    fechaInicio,
  });
  if (!datos.success) throw new ErrorHttp(400, 'DATOS_INVALIDOS', { [prefijo]: datos.error.issues.map((i) => i.message).join('. ') });

  const [creado] = await crearTorneosDeLaConvocatoria(tx, organizacionId, datos.data, importacionId);
  // Con otra categoría de la misma edición, el link lleva también la categoría.
  const conCategoria = (await tx.torneo.count({ where: { organizacionId, edicion } })) > 1;
  await asignarSlugs(tx, [creado], conCategoria);
  // La inscripción ya está cerrada y las zonas vienen de un sorteo hecho afuera: se cargan como las de un sorteo manual.
  await tx.torneo.update({ where: { id: creado.id }, data: { estado: EstadoTorneo.INSCRIPCIONES_CERRADAS, modoSorteo: ModoSorteo.MANUAL } });

  for (const jugadorId of todos) await registrarInscripcionPagada(tx, { torneoId: creado.id, jugadorId, medio: 'OTRO', monto: 0 });

  await confirmarZonas(tx, {
    torneoId: creado.id,
    zonas,
    estado: EstadoTorneo.GRUPOS_EN_CURSO,
    fechaLimite: sinResultado > 0 && valores.zonasHasta ? aFecha(valores.zonasHasta) : null,
  });

  // --- Los resultados, con las mismas reglas y la misma escritura que la carga a mano ---
  const partidos = await tx.partido.findMany({
    where: { torneoId: creado.id },
    select: { id: true, estado: true, fase: true, jugadorAId: true, jugadorBId: true },
  });
  const reglas = { estado: EstadoTorneo.GRUPOS_EN_CURSO, setsPorPartido: 3, terceroSet, gamesPorSet: 6, puntosTieBreak: 7, puntosSuperTieBreak: 10 };
  let conResultado = 0;
  for (const p of planificados) {
    if (p.resultado === null) continue;
    const [idI, idJ] = [idsPorZona[p.zona][p.i], idsPorZona[p.zona][p.j]];
    const partido = partidos.find((x) => (x.jugadorAId === idI && x.jugadorBId === idJ) || (x.jugadorAId === idJ && x.jugadorBId === idI));
    if (!partido) throw new Error(`No se creó el partido entre ${idI} y ${idJ}`);
    const resultado = partido.jugadorAId === idI ? p.resultado : darVuelta(p.resultado);
    const aGuardar = resultadoAGuardar(reglas, partido, resultado);
    // Un abandono que la auditoría completó se guarda con sus sets (decisión 166); el resto, como siempre.
    const sets = p.setsDelAbandono.length > 0 ? setsDelAbandonoDesde(p, partido.jugadorAId === idI) : aGuardar.sets;
    await guardarResultadoDelPartido(tx, partido.id, { ...aGuardar, sets });
    conResultado++;
  }

  return { torneoId: creado.id, nombre: `${edicion} · ${categoria.nombre}`, inscriptos: todos.length, partidos: partidos.length, conResultado };
}
