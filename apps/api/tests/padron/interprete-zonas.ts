// Un "modelo perfecto" para probar la auditoría de zonas sin IA: lee la grilla con reglas fijas y arma
// la respuesta que devolvería un modelo que no se equivoca. Los tests parten de acá y la mutan.
import type { CeldaLeida, RespuestaZonas } from '@setpoint/shared';
import { leerMarcas } from '../../src/modules/padron/importacion/auditar-zonas';
import { celdasNumeradas, type Grilla } from '../../src/modules/padron/importacion/leer-grilla-zonas';

export function interpretarCelda(id: number, texto: string): CeldaLeida {
  const marcas = leerMarcas(texto);
  const sets = marcas.sets.map(([propios, rival], k) => ({ propios, rival, superTieBreak: k === 2 }));
  const conMarca = marcas.wo || marcas.ganoG || marcas.perdioP;
  const completoYPareja = sets.length === 2 && sets.every((s) => (s.propios === 6 && s.rival === 0) || (s.propios === 0 && s.rival === 6));
  const tipo = !conMarca ? 'jugado' : completoYPareja ? 'walkover' : 'abandono';
  // Solo dice quién ganó cuando la celda lo dice: "(g)", "(P)" o un 6/0 6/0 de W.O.
  const ganador = marcas.ganoG ? 'fila' : marcas.perdioP ? 'columna' : tipo === 'walkover' ? (sets[0].propios === 6 ? 'fila' : 'columna') : null;
  return { id, tipo, sets, ganador };
}

export function respuestaPerfecta(grilla: Grilla): RespuestaZonas {
  return {
    esPlanillaDeZonas: true,
    motivo: null,
    edicion: null,
    categoria: null,
    etapa: null,
    anio: null,
    zonas: grilla.zonas.map((zona, z) => ({
      zona: z,
      letra: zona.letra,
      jugadores: zona.filas.map((fila, i) => {
        const palabras = zona.encabezado[i].replace(',', '').split(/\s+/);
        const [pg, ds, dg, puesto] = fila.totales.map((t) => (t === null ? null : Number(t)));
        return { fila: i, nombre: palabras.at(-1)!, apellido: palabras.slice(0, -1).join(' '), partidosGanados: pg, difSets: ds, difGames: dg, puesto };
      }),
    })),
    celdas: celdasNumeradas(grilla).map((c) => interpretarCelda(c.id, c.texto)),
  };
}
