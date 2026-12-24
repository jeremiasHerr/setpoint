// Los tipos de la pantalla de inicio. Los datos salen de torneosDeInicio.ts.
import type { ClaveCuadro, SituacionDelPartido } from '@setpoint/shared';
import type { ClaveEtapa } from './etapas';

export type TorneoEnBorrador = {
  id: number;
  calendario: string;
  nombre: string;
  detalle: string;
  // El tachito: un borrador se borra entero, con todas sus categorías (decisión 189).
  sePuedeBorrar: boolean;
  categorias: number;
};

// Lo que dibuja la miniatura de la estación actual de una fila (decisión 193).
export type Miniatura =
  // Inscripción y sorteo: una marca por lugar del cupo.
  | { tipo: 'cupo'; pagaron: number; cupo: number; nota: string }
  // Zonas: los partidos jugados sobre el total, que son lo que dibujan sus marcas.
  | {
      tipo: 'zonas';
      titulo: string;
      hechos: number;
      total: number;
      nota: string;
      zonas: { grupo: string; partidos: SituacionDelPartido[] }[];
    }
  | {
      tipo: 'cuadros';
      titulo: string;
      hechos: number;
      total: number;
      nota: string;
      cuadros: { cuadro: ClaveCuadro; rondas: SituacionDelPartido[][] }[];
    }
  | { tipo: 'cierre'; campeon: string | null; termino: string | null };

// Una categoría publicada: una fila de la línea de etapas. `id` es el del torneo, no el de la convocatoria.
export type FilaDeTorneo = {
  id: number;
  etapa: ClaveEtapa;
  // A qué pertenece: el torneo del calendario, "torneo suelto" o "del circuito" (decisión 094).
  calendario: string;
  nombre: string;
  detalle: string;
  // Para el link que se copia, con el nombre del torneo (decisión 140).
  slugPublico: string | null;
  // La que abre el engranaje, mientras se pueda editar (decisión 101).
  convocatoriaId: number;
  sePuedeEditar: boolean;
  // El tachito: mientras nadie pagó (decisión 189). `esperando` son las reservas, solicitudes y
  // lista de espera sin pagar que se borran con ella.
  sePuedeBorrar: boolean;
  esperando: number;
  // Las otras categorías de la convocatoria, que no se borran con esta.
  otrasCategorias: number;
  // Las leyendas de las estaciones ya pasadas, una por estación: "28 pagaron", "sorteado".
  pasadas: string[];
  miniatura: Miniatura;
  // Zonas o cuadros con todos los partidos resueltos: lo que sigue es cerrarlos.
  sePuedeCerrar: boolean;
  precio: number;
  pagaron: number;
  cupo: number;
};

// Un día de la semana del circuito en que algo vence, cierra o empieza.
export type Hito = {
  // 'AAAA-MM-DD'
  fecha: string;
  etapa: ClaveEtapa;
  titulo: string;
  detalle: string;
};

// `torneoId` es el de la categoría: «Resolver» lleva a su tablero.
export type Aviso =
  | { tipo: 'partidos-vencidos'; torneoId: number; categoria: string; partidos: number }
  // «Cerrar la inscripción» lleva a Inscripciones, que tiene el botón. `cierre` es 'AAAA-MM-DD'.
  // `pocosPagos`, si los que pagaron no alcanzan para las zonas: no se puede cerrar (decisión 025).
  | {
      tipo: 'inscripcion-sin-cerrar';
      torneoId: number;
      categoria: string;
      cierre: string;
      pocosPagos: {
        pagaron: number;
        minimo: number;
        // Donde se cambian las fechas. null si otra categoría ya cerró: la convocatoria ya no se edita.
        convocatoriaId: number | null;
      } | null;
    };

// Una categoría con la inscripción abierta que cierra pronto y todavía no tiene los pagos para
// sortear las zonas (decisión 125). No venció nada: va aparte de «Necesita tu atención», sin rojo.
export type PocosInscriptos = {
  torneoId: number;
  slugPublico: string | null;
  nombre: string;
  pagaron: number;
  minimo: number;
  // 0 si cierra hoy.
  diasParaElCierre: number;
};

export type TorneosDeInicio = {
  borradores: TorneoEnBorrador[];
  // De la etapa más avanzada a la menos, y después los terminados, del último que terminó al primero.
  filas: FilaDeTorneo[];
  avisos: Aviso[];
  pocosInscriptos: PocosInscriptos[];
  hitos: Hito[];
  // Los torneos en juego con casillero en el ranking: qué puntos reemplazan al cerrarse.
  casilleros: { convocatoria: string; etapa: string }[];
  organizacion: string;
  // Partidos sin resultado de los torneos en juego, y cuántos están vencidos.
  porJugar: number;
  vencidos: number;
  recaudadoEnInscripcionesAbiertas: number;
  nombreCuadroConsuelo: string;
};
