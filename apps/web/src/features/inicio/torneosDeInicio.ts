import {
  nombreCuadroConsuelo,
  type AvanceDelTorneo,
  type Circuito,
  type EstadoTorneo,
  type ResumenConvocatoria,
  type ResumenTorneo,
  type SituacionDelPartido,
} from '@setpoint/shared';
import { nombreDeRonda } from '../resultados/resultado';
import { diaConSemanaCorto, diaCorto, hoy } from '../torneos/texto';
import { ETAPAS, tituloDeRonda, type ClaveEtapa } from './etapas';
import type { FilaDeTorneo, Hito, Miniatura, TorneosDeInicio } from './tiposDeInicio';

// La etiqueta de arriba de cada fila: a qué pertenece el torneo (decisión 094).
function calendarioDe({ etapa, suelto }: ResumenConvocatoria) {
  if (suelto) return 'torneo suelto';
  return etapa ?? 'del circuito';
}

// "Primavera 26 · Tercera y Segunda": el borrador es uno solo aunque tenga varias categorías.
function nombreDelBorrador({ nombre, torneos }: ResumenConvocatoria) {
  return `${nombre} · ${torneos.map((t) => t.categoria).join(' y ')}`;
}

// Una fecha que ya pasó no se escribe en presente: el torneo no arrancó, así que lo que anunciaba
// todavía no ocurrió. Es el tono de Inscripciones: "la fecha de cierre era el viernes 13".
function fechaDeInicio(fechaInicio: string) {
  return `${fechaInicio < hoy() ? 'tenía que empezar' : 'empieza'} el ${diaCorto(fechaInicio)}`;
}

function detalleDeFechas({ cierreInscripcion, fechaInicio }: ResumenConvocatoria) {
  const partes = [
    cierreInscripcion && `${cierreInscripcion < hoy() ? 'Tenía que cerrar' : 'Cierra'} el ${diaCorto(cierreInscripcion)}`,
    fechaInicio && fechaDeInicio(fechaInicio),
  ].filter(Boolean);
  return partes.join(' · ') || 'Sin fechas todavía';
}

// De estado del torneo a etapa de la línea. Los borradores no llegan acá: van al pie.
function etapaDe(estado: EstadoTorneo, avance: AvanceDelTorneo | null): Exclude<ClaveEtapa, 'armando'> | null {
  switch (estado) {
    case 'publicado':
      return 'inscripcion';
    case 'inscripciones_cerradas':
      return 'sorteo';
    case 'zonas_generadas':
    case 'grupos_en_curso':
    case 'eliminatorias':
      if (!avance) return null;
      return estado === 'eliminatorias' || avance.fase === 'cuadros' ? 'cuadros' : 'zonas';
    case 'finalizado':
      return 'terminado';
    default:
      return null;
  }
}

// "16 jugadores · zonas hasta el vie 20 nov": qué se está jugando y hasta cuándo, o qué falta hacer.
function detalleEnJuego({ fechaInicio }: ResumenConvocatoria, { estado, inscriptos }: ResumenTorneo, avance: AvanceDelTorneo) {
  const jugadores = `${inscriptos} jugadores`;
  // Con el sorteo confirmado, sigue en zonas_generadas hasta la fecha de inicio (decisión 029).
  if (estado === 'zonas_generadas' && fechaInicio) return `${jugadores} · ${fechaDeInicio(fechaInicio)}`;
  if (avance.partidos > 0 && avance.jugados === avance.partidos) {
    return avance.fase === 'zonas' ? `${jugadores} · zonas completas: falta cerrarlas` : `${jugadores} · cuadros completos: falta cerrar el torneo`;
  }
  if (!avance.plazo) return jugadores;

  const tramo = avance.ronda ? nombreDeRonda(avance.ronda.ronda, avance.ronda.rondas) : 'zonas';
  const dia = diaConSemanaCorto(avance.plazo.fechaLimite);
  return `${jugadores} · ${tramo} ${avance.plazo.dias < 0 ? `con el plazo vencido el ${dia}` : `hasta el ${dia}`}`;
}

const contar = (situaciones: SituacionDelPartido[], cuales: SituacionDelPartido[]) => situaciones.filter((s) => cuales.includes(s)).length;

// "con fecha" es la que acordaron los dos, aunque falte cargar el resultado; "sin fecha", la que no.
function notaDeFechas(situaciones: SituacionDelPartido[]) {
  const conFecha = contar(situaciones, ['con_fecha', 'falta_cargar']);
  const sinFecha = contar(situaciones, ['sin_coordinar', 'vencido']);
  return [conFecha > 0 && `${conFecha} con fecha`, sinFecha > 0 && `${sinFecha} sin fecha`].filter(Boolean).join(' · ');
}

// Lo que cuenta la miniatura de las zonas y de los cuadros, con la misma cuenta que el tablero.
function miniaturaEnJuego(etapa: 'zonas' | 'cuadros', convocatoria: ResumenConvocatoria, torneo: ResumenTorneo, avance: AvanceDelTorneo): Miniatura {
  if (etapa === 'zonas') {
    // Se cuentan partidos y no zonas: las marcas son partidos, y "1 / 4 zonas" se leía como el avance.
    const partidos = avance.zonas.flatMap((z) => z.partidos);
    const hechos = contar(partidos, ['jugado']);
    const completas = partidos.length > 0 && hechos === partidos.length;
    const sinEmpezar = torneo.estado === 'zonas_generadas';
    const nota = completas
      ? 'falta cerrarlas para armar los cuadros'
      : sinEmpezar && convocatoria.fechaInicio
        ? fechaDeInicio(convocatoria.fechaInicio).replace(/^empieza/, 'empiezan')
        : avance.plazo
          ? `${avance.plazo.dias < 0 ? 'plazo vencido el' : 'hasta el'} ${diaConSemanaCorto(avance.plazo.fechaLimite)}`
          : '';
    const titulo = completas ? 'Zonas completas' : sinEmpezar ? 'Zonas sorteadas' : 'Jugados';
    return { tipo: 'zonas', titulo, hechos, total: partidos.length, nota, zonas: avance.zonas };
  }

  // La ronda que se está jugando: la primera que tiene algo sin resolver, en cualquiera de los cuadros.
  const cantidadDeRondas = Math.max(0, ...avance.cuadros.map((c) => c.rondas.length));
  const rondaDe = (n: number) => avance.cuadros.flatMap((c) => c.rondas[n - 1] ?? []);
  let actual = cantidadDeRondas;
  for (let n = 1; n <= cantidadDeRondas; n++) {
    if (rondaDe(n).some((s) => s !== 'jugado')) {
      actual = n;
      break;
    }
  }
  const partidos = rondaDe(actual);
  const hechos = contar(partidos, ['jugado']);
  return {
    tipo: 'cuadros',
    titulo: tituloDeRonda(actual, avance.cuadros[0]?.rondas.length ?? cantidadDeRondas),
    hechos,
    total: partidos.length,
    nota: hechos === partidos.length ? 'falta cerrar el torneo' : notaDeFechas(partidos),
    cuadros: avance.cuadros,
  };
}

// '2026-09-05' -> '05/09/2026', como en la referencia.
const fechaCompleta = (dia: string) => dia.split('-').reverse().join('/');

// Del último que se cerró al primero. Los que se cerraron sin guardar la fecha van al final.
const porCierre = (a: ResumenTorneo, b: ResumenTorneo) =>
  (b.terminado?.cerradoEl ?? '').localeCompare(a.terminado?.cerradoEl ?? '');

// Faltando esto o menos para el cierre, una inscripción que no llega al mínimo se avisa (decisión
// 125). Antes, todavía hay tiempo de que se anoten; después de cerrar ya no se puede sortear.
const DIAS_PARA_AVISAR = 3;

// Arma la pantalla de inicio con lo que sabe la API. Desde que se publica, una fila por categoría:
// cada una cierra su inscripción por separado y puede estar en un momento distinto (decisión 026).
export function aTorneosDeInicio(convocatorias: ResumenConvocatoria[], circuito: Circuito): TorneosDeInicio {
  const consuelo = nombreCuadroConsuelo(circuito.nombreCuadroConsuelo);

  const categorias = convocatorias
    .filter((c) => c.estado !== 'borrador')
    .flatMap((convocatoria) =>
      convocatoria.torneos.flatMap((torneo) => {
        const etapa = etapaDe(torneo.estado, torneo.avance);
        // El espacio duro después del "·": si el nombre no entra, corta antes y no lo deja colgando.
        return etapa ? [{ convocatoria, torneo, etapa, nombre: `${convocatoria.nombre} ·\u00A0${torneo.categoria}` }] : [];
      }),
    );
  const enEtapa = (...etapas: ClaveEtapa[]) => categorias.filter((c) => etapas.includes(c.etapa));
  const abiertas = enEtapa('inscripcion');
  const enJuego = enEtapa('zonas', 'cuadros');

  const filas: FilaDeTorneo[] = categorias.map(({ convocatoria, torneo, etapa, nombre }) => {
    const { avance } = torneo;
    const sorteado = 'sorteado';
    const pagaron = `${torneo.inscriptos} pagaron`;
    const jugadasEnZonas = avance ? avance.zonas.flatMap((z) => z.partidos) : [];

    let detalle = detalleDeFechas(convocatoria);
    let pasadas: string[] = [];
    let miniatura: Miniatura;
    if (etapa === 'inscripcion') {
      const cierre = convocatoria.cierreInscripcion;
      const nota = cierre ? `${cierre < hoy() ? 'tenía que cerrar' : 'cierra'} el ${diaCorto(cierre)}` : '';
      miniatura = { tipo: 'cupo', pagaron: torneo.inscriptos, cupo: torneo.cupo, nota };
    } else if (etapa === 'sorteo') {
      detalle = convocatoria.fechaInicio ? `Inscripción cerrada · ${fechaDeInicio(convocatoria.fechaInicio)}` : 'Inscripción cerrada';
      pasadas = [pagaron];
      miniatura = { tipo: 'cupo', pagaron: torneo.inscriptos, cupo: torneo.cupo, nota: 'inscripción cerrada' };
    } else if (etapa === 'terminado') {
      detalle = `${torneo.inscriptos} jugadores`;
      pasadas = [pagaron, sorteado, 'zonas cerradas', 'cuadros jugados'];
      miniatura = {
        tipo: 'cierre',
        campeon: torneo.terminado?.campeon ? `${torneo.terminado.campeon.nombre} ${torneo.terminado.campeon.apellido}` : null,
        termino: torneo.terminado?.cerradoEl ? fechaCompleta(torneo.terminado.cerradoEl) : null,
      };
    } else {
      // zonas o cuadros: etapaDe ya se aseguró de que hay avance.
      detalle = detalleEnJuego(convocatoria, torneo, avance!);
      pasadas = [pagaron, sorteado];
      if (etapa === 'cuadros') pasadas.push(`${contar(jugadasEnZonas, ['jugado'])} / ${jugadasEnZonas.length} jugados`);
      miniatura = miniaturaEnJuego(etapa, convocatoria, torneo, avance!);
    }

    return {
      id: torneo.id,
      etapa,
      calendario: calendarioDe(convocatoria),
      nombre,
      detalle,
      slugPublico: torneo.slugPublico,
      convocatoriaId: convocatoria.id,
      sePuedeEditar: convocatoria.sePuedeEditar,
      sePuedeBorrar: torneo.sePuedeBorrar,
      esperando: torneo.esperando,
      otrasCategorias: convocatoria.torneos.length - 1,
      pasadas,
      miniatura,
      sePuedeCerrar: !!avance && avance.partidos > 0 && avance.jugados === avance.partidos,
      precio: convocatoria.precio,
      pagaron: torneo.inscriptos,
      cupo: torneo.cupo,
    };
  });

  // Los terminados, del último que cerró; el resto, de la etapa más avanzada a la menos, como vienen.
  const terminados = categorias
    .filter((c) => c.etapa === 'terminado')
    .sort((a, b) => porCierre(a.torneo, b.torneo))
    .map((c) => filas.find((f) => f.id === c.torneo.id)!);
  const activas = filas.filter((f) => f.etapa !== 'terminado').sort((a, b) => ETAPAS[b.etapa].indice - ETAPAS[a.etapa].indice);

  const hitos: Hito[] = [
    ...categorias.flatMap(({ convocatoria, torneo, etapa, nombre }): Hito[] => {
      const { cierreInscripcion, fechaInicio } = convocatoria;
      if (etapa === 'inscripcion' || etapa === 'sorteo') {
        return [
          ...(cierreInscripcion && etapa === 'inscripcion'
            ? [{ fecha: cierreInscripcion, etapa, titulo: 'Cierra la inscripción', detalle: `${nombre} · pagaron ${torneo.inscriptos} de ${torneo.cupo}` }]
            : []),
          ...(fechaInicio ? [{ fecha: fechaInicio, etapa: 'zonas' as const, titulo: 'Empieza el torneo', detalle: nombre }] : []),
        ];
      }
      const { avance } = torneo;
      if (!avance) return [];
      if (torneo.estado === 'zonas_generadas') {
        return fechaInicio ? [{ fecha: fechaInicio, etapa, titulo: 'Empiezan las zonas', detalle: nombre }] : [];
      }
      if (!avance.plazo) return [];
      const tramo = avance.ronda ? nombreDeRonda(avance.ronda.ronda, avance.ronda.rondas) : 'las zonas';
      const situaciones = [...avance.zonas.flatMap((z) => z.partidos), ...avance.cuadros.flatMap((c) => c.rondas.flat())];
      const sinFecha = contar(situaciones, ['sin_coordinar', 'vencido']);
      return [
        {
          fecha: avance.plazo.fechaLimite,
          etapa,
          titulo: `Vence el plazo de ${tramo}`,
          detalle: sinFecha > 0 ? `${nombre} · ${sinFecha} sin fecha` : nombre,
        },
      ];
    }),
  ];

  return {
    borradores: convocatorias
      .filter((c) => c.estado === 'borrador')
      .map((c) => ({
        id: c.id,
        calendario: calendarioDe(c),
        nombre: nombreDelBorrador(c),
        detalle: detalleDeFechas(c),
        sePuedeBorrar: c.torneos.every((t) => t.sePuedeBorrar),
        categorias: c.torneos.length,
      })),
    filas: [...activas, ...terminados],
    avisos: [
      ...enJuego.flatMap(({ torneo, nombre }) =>
        torneo.avance && torneo.avance.vencidos > 0
          ? [{ tipo: 'partidos-vencidos' as const, torneoId: torneo.id, categoria: nombre, partidos: torneo.avance.vencidos }]
          : [],
      ),
      // La inscripción sigue abierta con su fecha de cierre ya pasada: nadie la cerró.
      ...abiertas.flatMap(({ convocatoria, torneo, nombre }) =>
        convocatoria.cierreInscripcion && convocatoria.diasParaElCierre !== null && convocatoria.diasParaElCierre < 0
          ? [
              {
                tipo: 'inscripcion-sin-cerrar' as const,
                torneoId: torneo.id,
                categoria: nombre,
                cierre: convocatoria.cierreInscripcion,
                pocosPagos:
                  torneo.inscriptos < torneo.minimoParaSortear
                    ? {
                        pagaron: torneo.inscriptos,
                        minimo: torneo.minimoParaSortear,
                        convocatoriaId: convocatoria.torneos.every((t) => t.estado === 'publicado') ? convocatoria.id : null,
                      }
                    : null,
              },
            ]
          : [],
      ),
    ],
    pocosInscriptos: abiertas.flatMap(({ convocatoria, torneo, nombre }) => {
      const dias = convocatoria.diasParaElCierre;
      return dias !== null && dias >= 0 && dias <= DIAS_PARA_AVISAR && torneo.inscriptos < torneo.minimoParaSortear
        ? [
            {
              torneoId: torneo.id,
              slugPublico: torneo.slugPublico,
              nombre,
              pagaron: torneo.inscriptos,
              minimo: torneo.minimoParaSortear,
              diasParaElCierre: dias,
            },
          ]
        : [];
    }),
    hitos,
    casilleros: enJuego
      .filter(({ convocatoria }) => convocatoria.etapa && !convocatoria.suelto)
      .map(({ convocatoria }) => ({ convocatoria: convocatoria.nombre, etapa: convocatoria.etapa! }))
      .filter((c, i, todos) => todos.findIndex((otro) => otro.convocatoria === c.convocatoria) === i),
    organizacion: circuito.nombre,
    porJugar: enJuego.reduce((suma, { torneo }) => suma + (torneo.avance ? torneo.avance.partidos - torneo.avance.jugados : 0), 0),
    vencidos: enJuego.reduce((suma, { torneo }) => suma + (torneo.avance?.vencidos ?? 0), 0),
    recaudadoEnInscripcionesAbiertas: abiertas.reduce((suma, { convocatoria, torneo }) => suma + torneo.inscriptos * convocatoria.precio, 0),
    nombreCuadroConsuelo: consuelo,
  };
}
