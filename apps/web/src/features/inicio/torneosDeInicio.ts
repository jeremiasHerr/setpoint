import type { AvanceDelTorneo, Circuito, EstadoTorneo, ResumenConvocatoria, ResumenTorneo } from '@setpoint/shared';
import { nombreDeRonda } from '../resultados/resultado';
import { diaConSemana, diaCorto, hoy } from '../torneos/texto';
import type { TorneosDeInicio } from './tiposDeInicio';

// La etiqueta de arriba de cada tarjeta: a qué pertenece el torneo (decisión 094).
function calendarioDe({ etapa, suelto }: ResumenConvocatoria) {
  if (suelto) return 'torneo suelto';
  return etapa ?? 'del circuito';
}

const EN_JUEGO: EstadoTorneo[] = ['zonas_generadas', 'grupos_en_curso', 'eliminatorias'];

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

// Desde que se publica, una tarjeta por categoría: cada una cierra su inscripción por separado
// y puede estar en un momento distinto que las demás (decisión 026).
function categoriasEn(convocatorias: ResumenConvocatoria[], estados: EstadoTorneo[]) {
  return convocatorias.flatMap((convocatoria) =>
    convocatoria.torneos
      .filter((t) => estados.includes(t.estado))
      .map((torneo) => ({
        convocatoria,
        torneo,
        nombre: `${convocatoria.nombre} · ${torneo.categoria}`,
        calendario: calendarioDe(convocatoria),
      })),
  );
}

// "16 jugadores · zonas hasta el viernes 20": qué se está jugando y hasta cuándo, o qué falta hacer.
function detalleEnJuego({ fechaInicio }: ResumenConvocatoria, { estado, inscriptos }: ResumenTorneo, avance: AvanceDelTorneo) {
  const jugadores = `${inscriptos} jugadores`;
  // Con el sorteo confirmado, sigue en zonas_generadas hasta la fecha de inicio (decisión 029).
  if (estado === 'zonas_generadas' && fechaInicio) return `${jugadores} · ${fechaDeInicio(fechaInicio)}`;
  if (avance.partidos > 0 && avance.jugados === avance.partidos) {
    return avance.fase === 'zonas' ? `${jugadores} · zonas completas: falta cerrarlas` : `${jugadores} · cuadros completos: falta cerrar el torneo`;
  }
  if (!avance.plazo) return jugadores;

  const tramo = avance.ronda ? nombreDeRonda(avance.ronda.ronda, avance.ronda.rondas) : 'zonas';
  const dia = diaConSemana(avance.plazo.fechaLimite);
  return `${jugadores} · ${tramo} ${avance.plazo.dias < 0 ? `con el plazo vencido el ${dia}` : `hasta el ${dia}`}`;
}

// '2026-09-05' -> '05/09/2026', como en la referencia.
const fechaCompleta = (dia: string) => dia.split('-').reverse().join('/');

// Del último que se cerró al primero. Los que se cerraron sin guardar la fecha van al final.
const porCierre = (a: ResumenTorneo, b: ResumenTorneo) =>
  (b.terminado?.cerradoEl ?? '').localeCompare(a.terminado?.cerradoEl ?? '');

// Faltando esto o menos para el cierre, una inscripción que no llega al mínimo se avisa (decisión
// 125). Antes, todavía hay tiempo de que se anoten; después de cerrar ya no se puede sortear.
const DIAS_PARA_AVISAR = 3;

// Arma la pantalla de inicio con lo que sabe la API.
export function aTorneosDeInicio(convocatorias: ResumenConvocatoria[], circuito: Circuito): TorneosDeInicio {
  const borradores = convocatorias.filter((c) => c.estado === 'borrador');
  const abiertas = categoriasEn(convocatorias, ['publicado']);
  // Confirmar el sorteo pasa el torneo a zonas_generadas: con la inscripción cerrada, todavía no se sorteó.
  const paraSortear = categoriasEn(convocatorias, ['inscripciones_cerradas']);
  // Desde el sorteo confirmado hasta el cierre (decisión 080).
  const enJuego = categoriasEn(convocatorias, EN_JUEGO);
  const terminados = categoriasEn(convocatorias, ['finalizado']).sort((a, b) => porCierre(a.torneo, b.torneo));

  return {
    borradores: borradores.map((c) => ({
      id: c.id,
      calendario: calendarioDe(c),
      nombre: nombreDelBorrador(c),
      detalle: detalleDeFechas(c),
      sePuedeBorrar: c.torneos.every((t) => t.sePuedeBorrar),
      categorias: c.torneos.length,
    })),
    conInscripcionAbierta: abiertas.map(({ convocatoria, torneo, nombre, calendario }) => ({
      id: torneo.id,
      slugPublico: torneo.slugPublico,
      convocatoriaId: convocatoria.id,
      sePuedeEditar: convocatoria.sePuedeEditar,
      calendario,
      nombre,
      detalle: detalleDeFechas(convocatoria),
      pagaron: torneo.inscriptos,
      cupo: torneo.cupo,
      sePuedeBorrar: torneo.sePuedeBorrar,
      esperando: torneo.esperando,
      otrasCategorias: convocatoria.torneos.length - 1,
    })),
    paraSortear: paraSortear.map(({ convocatoria, torneo, nombre, calendario }) => ({
      id: torneo.id,
      calendario,
      nombre,
      detalle: convocatoria.fechaInicio
        ? `Inscripción cerrada · ${fechaDeInicio(convocatoria.fechaInicio)}`
        : 'Inscripción cerrada',
      pagaron: torneo.inscriptos,
      cupo: torneo.cupo,
    })),
    enJuego: enJuego.flatMap(({ convocatoria, torneo, nombre, calendario }) =>
      torneo.avance
        ? [
            {
              id: torneo.id,
              calendario,
              nombre,
              estado: torneo.estado,
              detalle: detalleEnJuego(convocatoria, torneo, torneo.avance),
              partidosJugados: torneo.avance.jugados,
              partidosTotales: torneo.avance.partidos,
              partidosVencidos: torneo.avance.vencidos,
            },
          ]
        : [],
    ),
    terminados: terminados.map(({ torneo, nombre, calendario }) => ({
      id: torneo.id,
      calendario,
      nombre,
      termino: torneo.terminado?.cerradoEl ? fechaCompleta(torneo.terminado.cerradoEl) : null,
      campeon: torneo.terminado?.campeon ? `${torneo.terminado.campeon.nombre} ${torneo.terminado.campeon.apellido}` : null,
      jugadores: torneo.inscriptos,
    })),
    avisos: [
      ...enJuego.flatMap(({ torneo, nombre }) =>
        torneo.avance && torneo.avance.vencidos > 0
          ? [{ tipo: 'partidos-vencidos' as const, torneoId: torneo.id, categoria: nombre, partidos: torneo.avance.vencidos }]
          : [],
      ),
      // La inscripción sigue abierta con su fecha de cierre ya pasada: nadie la cerró.
      ...abiertas.flatMap(({ convocatoria, torneo, nombre }) =>
        convocatoria.cierreInscripcion && convocatoria.diasParaElCierre !== null && convocatoria.diasParaElCierre < 0
          ? [{ tipo: 'inscripcion-sin-cerrar' as const, torneoId: torneo.id, categoria: nombre, cierre: convocatoria.cierreInscripcion }]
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
    organizacion: circuito.nombre,
    jugadores: circuito.jugadores,
    categorias: circuito.categorias.length,
    recaudadoEnInscripcionesAbiertas: abiertas.reduce((suma, { convocatoria, torneo }) => suma + torneo.inscriptos * convocatoria.precio, 0),
    usaRanking: circuito.usaRanking,
  };
}
