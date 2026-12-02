// Tabla de posiciones de cada zona con la línea de corte (F07).
// Lógica pura: recibe inscriptos y partidos ya leídos, devuelve las zonas. No toca la base.
import type {
  CriterioDesempate,
  DestinoDeZona,
  FilaDePosiciones,
  MejoresDelPuestoSiguiente,
  ZonaDePosiciones,
  ZonaSimulada,
} from '@setpoint/shared';
import { conElResultado, tablaDeZona, type PartidoDeLaTabla } from './clasificacion';
import { agruparZonas, mejoresDelPuestoSiguiente, partidosSinResultado, zonasConResultados, type FormatoDeCuadros } from './cuadros';

export type InscriptoEnZona = {
  jugadorId: number;
  grupo: string;
  posicionSiembra: number;
  nombre: string;
  apellido: string;
};

export type PartidoEnZona = PartidoDeLaTabla & { grupo: string };

export type Corte = FormatoDeCuadros;

function destino(posicion: number, { clasificanPorGrupo, tieneComplementaria }: Corte): DestinoDeZona {
  if (posicion <= clasificanPorGrupo) return 'campeonato';
  return tieneComplementaria ? 'complementaria' : null;
}

// Una tabla por zona, de la A en adelante. Hace falta leer todas las zonas, aunque se quiera una:
// los mejores del puesto siguiente se eligen entre todas (decisión 164).
export function zonasConPosiciones(inscriptos: InscriptoEnZona[], partidos: PartidoEnZona[], corte: Corte): ZonaDePosiciones[] {
  const grupos = [...new Set(inscriptos.map((i) => i.grupo))].sort();
  const inscriptoDe = new Map(inscriptos.map((i) => [i.jugadorId, i]));
  const mejores = mejoresDelPuestoSiguiente(agruparZonas(inscriptos, partidos), corte, true);
  const entran = new Set(mejores.filas.slice(0, mejores.entran).map((f) => f.jugadorId));

  return grupos.map((grupo) => {
    const integrantes = inscriptos.filter((i) => i.grupo === grupo);
    const tabla = tablaDeZona(
      integrantes,
      partidos.filter((p) => p.grupo === grupo),
    );
    return {
      grupo,
      filas: tabla.map((fila): FilaDePosiciones => {
        const { nombre, apellido } = inscriptoDe.get(fila.jugadorId)!;
        const porMejorTercero = entran.has(fila.jugadorId);
        return {
          ...fila,
          nombre,
          apellido,
          desempateConElSiguiente: (fila.desempateConElSiguiente?.toLowerCase() ?? null) as CriterioDesempate | null,
          destino: porMejorTercero ? 'campeonato' : destino(fila.posicion, corte),
          porMejorTercero,
        };
      }),
    };
  });
}

// La tabla de los del puesto siguiente de todas las zonas, con los resultados de ahora y la misma
// comparación que arma los cuadros, pero solo entre las zonas que ya tienen algún resultado
// (decisión 179). null si el torneo no completa el Campeonato o no hace falta.
export function mejoresEnVivo(inscriptos: InscriptoEnZona[], partidos: PartidoEnZona[], corte: Corte): MejoresDelPuestoSiguiente | null {
  const zonas = agruparZonas(inscriptos, partidos);
  const { puesto, filas, entran } = mejoresDelPuestoSiguiente(zonas, corte, true);
  if (entran === 0) return null;

  const inscriptoDe = new Map(inscriptos.map((i) => [i.jugadorId, i]));
  const tamanos = new Set(zonasConResultados(zonas).filter((z) => z.integrantes.length >= puesto).map((z) => z.integrantes.length));
  return {
    puesto,
    entran,
    conDescarte: tamanos.size > 1,
    filas: filas.map((fila, i) => {
      const { nombre, apellido } = inscriptoDe.get(fila.jugadorId)!;
      const entra = i < entran;
      return {
        ...fila,
        nombre,
        apellido,
        desempateConElSiguiente: (fila.desempateConElSiguiente?.toLowerCase() ?? null) as CriterioDesempate | null,
        destino: entra ? 'campeonato' : corte.tieneComplementaria ? 'complementaria' : null,
        porMejorTercero: entra,
      };
    }),
  };
}

// La zona de un partido como quedaría con su resultado nuevo, sin guardar nada: es la vista
// previa de la carga (decisión 032). Sale de la misma cuenta que las posiciones.
export function simularZona(
  inscriptos: InscriptoEnZona[],
  partidos: PartidoEnZona[],
  corte: Corte,
  nuevo: PartidoEnZona,
): ZonaSimulada {
  const conNuevo = conElResultado(partidos, nuevo);
  const zona = zonasConPosiciones(inscriptos, conNuevo, corte).find((z) => z.grupo === nuevo.grupo)!;
  return { ...zona, partidosSinResultado: partidosSinResultado(conNuevo.filter((p) => p.grupo === nuevo.grupo)) };
}
