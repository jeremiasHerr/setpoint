import { z } from 'zod';
import type { SituacionDelPartido } from './tablero';
import type { ClaveCuadro } from './cuadros';

// Una convocatoria es lo que la organización publica en una sola pantalla: "Primavera 2026,
// Tercera y Segunda". En la base son varios Torneo, uno por categoría, que comparten todo
// salvo la categoría y el cupo (ver docs/decisiones/003-torneo-con-varias-categorias.md).

// Los grupos juegan todos contra todos (02-dominio §3.1). Cuántos juegan en cada uno lo elige el
// torneo, de 3 a 6, con 4 por defecto, que es el de POLENTA (decisión 180).
export const JUGADORES_POR_GRUPO_MINIMO = 3;
export const JUGADORES_POR_GRUPO_MAXIMO = 6;
export const JUGADORES_POR_GRUPO = 4;

// Con menos de 3 por zona no se sortea: la zona no alcanza para definir quién clasifica (decisión 015).
// Con zonas de 3, el cupo tiene que llenarse (decisión 180).
export const MINIMO_POR_ZONA = 3;

const entero = (min: number, max: number) =>
  z
    .number({ error: 'Tiene que ser un número' })
    .int('Tiene que ser un número entero')
    .min(min, `Como mínimo ${min}`)
    .max(max, `Como máximo ${max}`);

// Las fechas viajan como 'AAAA-MM-DD'. null = todavía sin definir: el borrador puede no tenerlas.
const fecha = z.iso.date('Fecha inválida').nullable().default(null);

const categoriaConCupo = z.object({
  // Por nombre, igual que en el padrón y en la configuración del circuito.
  categoria: z.string().trim().min(1).max(40),
  cupo: entero(2, 256),
});

export const estadosTorneo = [
  'borrador',
  'publicado',
  'inscripciones_cerradas',
  'zonas_generadas',
  'grupos_en_curso',
  'eliminatorias',
  'finalizado',
  'cancelado',
] as const;

export type EstadoTorneo = (typeof estadosTorneo)[number];

// Los valores por defecto son los de POLENTA, que coinciden con los del schema de Prisma.
export const convocatoriaSchema = z
  .object({
    // --- lo básico ---
    nombre: z.string({ error: 'Escribí el nombre del torneo' }).trim().min(2, 'Escribí el nombre del torneo').max(80),
    descripcion: z.string().trim().max(500).default(''),
    // Ajeno al circuito (decisión 089): sus categorías se escriben en el torneo y no son las del
    // circuito, no da puntos y se anota cualquiera del padrón.
    suelto: z.boolean().default(false),
    // null = no actualiza ningún casillero del ranking. Un torneo suelto nunca tiene.
    etapa: z.string().trim().min(1).max(40).nullable().default(null),
    // false: uno del circuito que la organización eligió que no sume, como un Master. Se siembra con
    // el ranking y no da puntos (decisión 216). true mientras no lo eligió.
    sumaAlRanking: z.boolean().default(true),
    categorias: z
      .array(categoriaConCupo)
      .min(1, 'Elegí al menos una categoría')
      .max(10)
      .refine(
        (lista) => new Set(lista.map((c) => c.categoria.toLowerCase())).size === lista.length,
        'Hay categorías repetidas',
      ),

    // --- inscripción ---
    precio: z.number({ error: 'Tiene que ser un número' }).min(0, 'No puede ser negativo').max(10_000_000).default(0),
    modoInscripcion: z.enum(['cerrada', 'con_aprobacion', 'abierta']).default('cerrada'),
    tieneListaEspera: z.boolean().default(true),
    // Cuánto se le guarda el lugar al primero de la lista cuando se libera uno (decisión 076).
    horasReservaListaEspera: entero(1, 72).default(24),
    cierreInscripcion: fecha,
    fechaInicio: fecha,

    // --- formato ---
    cantidadGrupos: entero(1, 32).default(8),
    jugadoresPorGrupo: entero(JUGADORES_POR_GRUPO_MINIMO, JUGADORES_POR_GRUPO_MAXIMO).default(JUGADORES_POR_GRUPO),
    clasificanPorGrupo: entero(1, JUGADORES_POR_GRUPO_MAXIMO - 1).default(2),
    tieneComplementaria: z.boolean().default(true),
    // Completa el Campeonato hasta la potencia de 2 con los mejores del puesto siguiente (decisión 164).
    completarCampeonato: z.boolean().default(false),

    // --- sistema de juego ---
    setsPorPartido: z.union([z.literal(3), z.literal(5)]).default(3),
    puntoDeOro: z.boolean().default(true),
    terceroSet: z.enum(['set_completo', 'super_tiebreak']).default('super_tiebreak'),
    gamesPorSet: entero(4, 9).default(6),
    puntosTieBreak: entero(5, 15).default(7),
    puntosSuperTieBreak: entero(7, 15).default(10),

    // --- plazos, en días ---
    plazoGruposDias: entero(1, 90).default(21),
    plazoPorRondaDias: entero(1, 30).default(7),
    // Reprogramar una fecha confirmada: cuántas veces por partido y con cuánta antelación (decisión 067).
    reprogramacionesPermitidas: entero(0, 3).default(1),
    horasAntelacionReprogramar: entero(0, 72).default(24),

    // --- sedes ---
    sedeGrupos: z.enum(['libre', 'designada']).default('libre'),
    sedeEliminatorias: z.enum(['libre', 'designada']).default('designada'),
    // Club de la organización donde se juegan las eliminatorias, por nombre. Opcional:
    // los clubes registrados lo son.
    clubSede: z.string().trim().min(1).max(80).nullable().default(null),
  })
  .superRefine((datos, ctx) => {
    if (datos.suelto && datos.etapa !== null) {
      ctx.addIssue({ code: 'custom', path: ['etapa'], message: 'Un torneo suelto no suma al ranking del circuito' });
    }
    if (!datos.sumaAlRanking && datos.etapa !== null) {
      ctx.addIssue({ code: 'custom', path: ['etapa'], message: 'Un torneo que no suma no tiene torneo del calendario' });
    }

    if (datos.clasificanPorGrupo > datos.jugadoresPorGrupo - 1) {
      ctx.addIssue({
        code: 'custom',
        path: ['clasificanPorGrupo'],
        message: `Con grupos de ${datos.jugadoresPorGrupo} pasan hasta ${datos.jugadoresPorGrupo - 1}`,
      });
    }

    const lugares = datos.cantidadGrupos * datos.jugadoresPorGrupo;
    datos.categorias.forEach((c, i) => {
      if (c.cupo > lugares) {
        ctx.addIssue({
          code: 'custom',
          path: ['categorias', i, 'cupo'],
          message: `Con ${datos.cantidadGrupos} grupos de ${datos.jugadoresPorGrupo} entran hasta ${lugares}`,
        });
      }
    });

    // Las fechas 'AAAA-MM-DD' se comparan bien como texto.
    if (datos.cierreInscripcion && datos.fechaInicio && datos.cierreInscripcion > datos.fechaInicio) {
      ctx.addIssue({
        code: 'custom',
        path: ['cierreInscripcion'],
        message: 'La inscripción tiene que cerrar antes de que empiece el torneo',
      });
    }
  });

// Lo que manda la web: los campos con valor por defecto pueden faltar.
export type DatosConvocatoriaEntrada = z.input<typeof convocatoriaSchema>;
export type DatosConvocatoria = z.output<typeof convocatoriaSchema>;

// Punto de partida del formulario de nuevo torneo. Zod completa los valores por defecto;
// el nombre y las categorías los elige la organización.
export function convocatoriaInicial(categorias: string[]): DatosConvocatoria {
  const datos = convocatoriaSchema.parse({ nombre: 'provisorio', categorias: [{ categoria: 'x', cupo: 2 }] });
  const cupo = datos.cantidadGrupos * datos.jugadoresPorGrupo;
  return { ...datos, nombre: '', categorias: categorias.map((categoria) => ({ categoria, cupo })) };
}

// Qué se puede cambiar de una convocatoria (decisión 215):
//   completa: en borrador o con la inscripción abierta en todas las categorías, todo.
//   sin_cuadros: con la inscripción cerrada y sin cuadros, el nombre, la descripción, las sedes,
//     el cuadro consuelo y «Completar el Campeonato», que recién se usan al cerrar las zonas.
//   datos: con los cuadros armados en alguna categoría, el nombre, la descripción y las sedes.
export type QueSeEdita = 'completa' | 'sin_cuadros' | 'datos';

// Lo que devuelve la API. `id` es el del primer torneo de la convocatoria y es el que va en la URL.
export type Convocatoria = DatosConvocatoria & {
  id: number;
  estado: EstadoTorneo;
  // null: no se puede cambiar nada (un torneo cancelado).
  queSeEdita: QueSeEdita | null;
  // slugPublico: lo que va en el link público, desde que se publica (decisión 140).
  torneos: { id: number; categoria: string; slugPublico: string | null }[];
};

// Una categoría de la convocatoria en el listado. `id` es el del torneo: el que va en la URL de
// Inscripciones y del sorteo. Cada categoría cierra la inscripción por separado, así que el
// estado puede no ser el mismo que el de las demás.
export type ResumenTorneo = {
  id: number;
  categoria: string;
  // Lo que va en el link público que se copia para el grupo. null en borrador (decisión 140).
  slugPublico: string | null;
  estado: EstadoTorneo;
  cupo: number;
  // Los que ya pagaron.
  inscriptos: number;
  // Los que hacen falta para sortear las zonas: 3 por zona (decisión 025). Con menos no se puede
  // cerrar la inscripción, y el inicio lo avisa antes del cierre (decisión 125).
  minimoParaSortear: number;
  // Cómo viene, para su tarjeta en el inicio: desde que se confirma el sorteo hasta el cierre
  // (decisión 080). null en los demás estados.
  avance: AvanceDelTorneo | null;
  // Solo con el torneo cerrado. null en los demás estados.
  terminado: {
    // 'AAAA-MM-DD', en Argentina. null si se cerró antes de que se guardara la fecha.
    cerradoEl: string | null;
    // El ganador de la final del cuadro principal.
    campeon: { nombre: string; apellido: string } | null;
  } | null;
  // El tachito de su tarjeta en el inicio: en borrador o con la inscripción abierta, sin pagos, sin
  // partidos y sin puntos (decisión 189).
  sePuedeBorrar: boolean;
  // Reservas, solicitudes y lista de espera sin pagar, que se borran con el torneo.
  esperando: number;
};

export type AvanceDelTorneo = {
  // zonas: desde el sorteo confirmado hasta que se cierran las zonas. cuadros: después.
  fase: 'zonas' | 'cuadros';
  // Del torneo entero: los de las zonas y, desde que se cierran, también los de los cuadros. Sin
  // cancelados. Vencido es lo mismo que en el tablero (decisión 060).
  partidos: number;
  jugados: number;
  vencidos: number;
  // El plazo que corre, como en el tablero. null si no queda nada pendiente con fecha límite.
  plazo: { fechaLimite: string; dias: number } | null;
  // En los cuadros, la ronda del partido que marca el plazo, para nombrarla ("cuartos de final").
  // null en las zonas o sin plazo.
  ronda: { ronda: number; rondas: number } | null;
  // Lo que dibuja la línea de etapas del inicio (decisión 193): la situación de cada partido, con
  // la misma cuenta que el tablero. Una entrada por zona, en orden de letra.
  zonas: { grupo: string; partidos: SituacionDelPartido[] }[];
  // Desde que se arman los cuadros: uno por cuadro, el Campeonato primero, con una lista por ronda
  // (la primera es la ronda 1). Vacío en las zonas.
  cuadros: { cuadro: ClaveCuadro; rondas: SituacionDelPartido[][] }[];
};

// Una fila del listado de torneos de la organización: una por convocatoria, no por categoría.
export type ResumenConvocatoria = {
  id: number;
  nombre: string;
  // El del primer torneo: borrador y publicado son de toda la convocatoria a la vez.
  estado: EstadoTorneo;
  // El torneo del calendario, para la etiqueta de su tarjeta en el inicio. null si no tiene.
  etapa: string | null;
  // Ajeno al circuito (decisión 089).
  suelto: boolean;
  // La misma regla que "Editar el torneo" en la franja: el engranaje de su tarjeta (decisión 101).
  sePuedeEditar: boolean;
  torneos: ResumenTorneo[];
  cierreInscripcion: string | null;
  // Cuántos días faltan para el cierre de la inscripción, contados en Argentina: 0 si cierra hoy,
  // negativo si la fecha ya pasó. null sin fecha de cierre.
  diasParaElCierre: number | null;
  fechaInicio: string | null;
  precio: number;
};
