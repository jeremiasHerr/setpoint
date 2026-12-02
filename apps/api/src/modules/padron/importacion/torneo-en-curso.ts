// Del torneo detectado en una planilla de zonas a lo que se crea: cómo se emparejan sus jugadores con el
// padrón, cómo quedan las zonas y la siembra, y qué partidos llevan resultado. Lógica pura: no toca la
// base ni llama a la IA. La que escribe en la base es `crear-torneo-en-curso.ts`.
import { EstadoPartido, EstadoTorneo, FasePartido, TerceroSet } from '@prisma/client';
import {
  coincideConElNombre,
  edicionDelTorneo,
  entranAlCampeonatoPorElPuestoSiguiente,
  letrasDeZonas,
  seParecenLosNombres,
  type ConfigDelTorneo,
  type DatosResultado,
  type TorneoDetectado,
  type ValoresDelTorneo,
} from '@setpoint/shared';
import { ErrorHttp } from '../../../middleware/errores';
import { resultadoAGuardar } from '../../competencia/resultados.service';
import { ordenarSiembra, type Azar, type Zona } from '../../competencia/sorteo';
import { normalizar } from './entre-hojas';

// --- Emparejar a los jugadores de las zonas con el padrón ---

export type PersonaDelPadron = { id: number; nombre: string; apellido: string; categoria: string | null };

export type Emparejamiento =
  | { tipo: 'vincular'; jugadorId: number }
  | { tipo: 'crear' }
  | { tipo: 'revisar'; motivo: string; candidatos: PersonaDelPadron[] };

// La clave con la que viaja la elección de un jugador a revisar: zona y renglón de la grilla, desde 0.
export const claveDeJugador = (zona: number, fila: number) => `${zona}.${fila}`;

// Las palabras de un nombre, sin tildes, mayúsculas, comas ni puntos: "Zabala, Ezequiel" y "Ezequiel
// Zabala" son las mismas. Es la misma normalización que usa la importación del ranking.
const palabrasDe = (texto: string) => normalizar(texto.replace(/[,.]/g, ' ')).split(' ').filter(Boolean);
const claveDePalabras = (texto: string) => palabrasDe(texto).sort().join(' ');

// Las palabras de un apellido del padrón que cuentan para decir que "ya hay un Ríos": las de menos de
// tres letras (de, la, da) las comparten demasiados apellidos.
const PALABRA_MINIMA = 3;

// Con quién se empareja el nombre de la planilla (decisión 146 para la búsqueda, 118 para no duplicar):
//   1. Un jugador del padrón con exactamente las mismas palabras, en cualquier orden: es ese.
//   2. Si no, cualquiera que contenga todas las palabras, dos con el mismo nombre, o una palabra que
//      sea el apellido de alguien del padrón: va a revisión. Solo con eso se evita crear un duplicado
//      de alguien que ya está.
//   3. Si nada coincide pero el nombre se parece a alguien, con un error de tipeo (decisión 186): también
//      va a revisión, nunca se vincula ni se crea solo.
//   4. Si no se parece a nadie, es un jugador nuevo.
export function emparejar(enLaPlanilla: string, padron: PersonaDelPadron[]): Emparejamiento {
  const clave = claveDePalabras(enLaPlanilla);
  const busqueda = enLaPlanilla.replace(/[,.]/g, ' ');
  const candidatos = padron.filter((p) => coincideConElNombre(p, busqueda));

  const exactos = candidatos.filter((p) => claveDePalabras(`${p.nombre} ${p.apellido}`) === clave);
  if (exactos.length === 1) return { tipo: 'vincular', jugadorId: exactos[0].id };
  if (exactos.length > 1) return { tipo: 'revisar', motivo: 'Hay más de un jugador con ese nombre en el padrón', candidatos: exactos };
  if (candidatos.length > 0) return { tipo: 'revisar', motivo: 'Se parece a alguien del padrón: no es seguro que sea el mismo', candidatos };

  const delNombre = palabrasDe(enLaPlanilla).filter((p) => p.length >= PALABRA_MINIMA);
  const mismoApellido = padron.filter((p) => palabrasDe(p.apellido).some((a) => a.length >= PALABRA_MINIMA && delNombre.includes(a)));
  if (mismoApellido.length > 0) {
    return { tipo: 'revisar', motivo: `Ya hay ${mismoApellido.length === 1 ? 'un jugador' : 'jugadores'} con ese apellido en el padrón`, candidatos: mismoApellido };
  }
  const parecidos = padron.filter((p) => seParecenLosNombres(p, busqueda));
  if (parecidos.length > 0) {
    const nombres = parecidos.map((p) => `${p.nombre} ${p.apellido}`).join(', ');
    return { tipo: 'revisar', motivo: `Se parece a ${nombres}, del padrón`, candidatos: parecidos };
  }
  return { tipo: 'crear' };
}

// --- Zonas y siembra ---

// Las zonas con los jugadores de cada una, por id. La letra es la de la planilla; si falta alguna o se
// repite, van A, B, C... en el orden de la planilla.
export function armarZonas(zonas: { letra: string | null; jugadorIds: number[] }[], siembra: number[]): Zona[] {
  const letras = zonas.map((z) => z.letra?.trim().toUpperCase() ?? '');
  const sirven = letras.every((l) => l !== '') && new Set(letras).size === letras.length;
  const de = sirven ? letras : letrasDeZonas(zonas.length);
  return zonas.map((zona, i) => ({
    grupo: de[i],
    integrantes: zona.jugadorIds
      .map((jugadorId) => ({ jugadorId, posicionSiembra: siembra.indexOf(jugadorId) + 1 }))
      .sort((a, b) => a.posicionSiembra - b.posicionSiembra),
  }));
}

// La siembra del torneo: de más a menos puntos, y los empatados al azar entre ellos (decisión 013).
export const sembrar = (jugadores: { jugadorId: number; puntos: number }[], azar: Azar) => ordenarSiembra(jugadores, azar);

// --- Partidos ---

type Marcador = { gamesA: number; gamesB: number; esSuperTieBreak: boolean; tieBreakA: null; tieBreakB: null };

export type PartidoPlanificado = {
  zona: number;
  // Las filas de la grilla: el partido es entre el jugador `i` y el jugador `j`.
  i: number;
  j: number;
  // El resultado desde el jugador i (sets con games A = los de i), validado con las reglas del torneo.
  // null si se crea sin resultado.
  resultado: DatosResultado | null;
  // Solo en un abandono que la auditoría decidió completar (decisión 166): los sets que se guardan, desde
  // el jugador i, ya validados como si se hubieran jugado. Vacío si se guarda sin sets (decisión 059).
  setsDelAbandono: Marcador[];
  // Por qué no tiene resultado, si no lo tiene.
  motivo: string | null;
  sinJugar: boolean;
};

// Un tercer set a 10 o más es un super tie-break: ese torneo se juega con super tie-break. Si ningún
// partido trae tercer set, vale el de la convocatoria por defecto.
export function terceroSetDelTorneo(torneo: Pick<TorneoDetectado, 'zonas'>): TerceroSet {
  const hayTercero = torneo.zonas.some((z) => z.celdas.some((fila) => fila.some((c) => c && c.sets.length >= 3)));
  const haySuper = torneo.zonas.some((z) =>
    z.celdas.some((fila) => fila.some((c) => c?.sets.some((s) => s.superTieBreak && Math.max(s.propios, s.rival) >= 10))),
  );
  return haySuper || !hayTercero ? TerceroSet.SUPER_TIEBREAK : TerceroSet.SET_COMPLETO;
}

// Los partidos de cada zona con su resultado, leído de la grilla. Un cruce queda sin resultado si no se
// jugó, si alguna de sus celdas tiene un problema de la auditoría, o si el resultado no pasa las reglas
// del torneo (el mismo control que la carga a mano). `idDe` da el id del jugador de una fila: en la
// vista es uno inventado, y al crear, el real.
export function planificarPartidos(
  torneo: Pick<TorneoDetectado, 'zonas'>,
  idDe: (zona: number, fila: number) => number,
  terceroSet: TerceroSet,
): PartidoPlanificado[] {
  const reglas = { estado: EstadoTorneo.GRUPOS_EN_CURSO, setsPorPartido: 3, terceroSet, gamesPorSet: 6, puntosTieBreak: 7, puntosSuperTieBreak: 10 };
  const planificados: PartidoPlanificado[] = [];

  torneo.zonas.forEach((zona, z) => {
    for (let i = 0; i < zona.jugadores.length; i++) {
      for (let j = i + 1; j < zona.jugadores.length; j++) {
        const [a, b] = [zona.celdas[i]?.[j] ?? null, zona.celdas[j]?.[i] ?? null];
        const base = { zona: z, i, j };
        const sinResultado = (motivo: string, sinJugar = false): PartidoPlanificado => ({ ...base, resultado: null, setsDelAbandono: [], motivo, sinJugar });

        if (!a || !b) {
          planificados.push(sinResultado('La planilla no tiene la celda de este cruce'));
          continue;
        }
        if (a.problema || b.problema) {
          planificados.push(sinResultado((a.problema ?? b.problema)!));
          continue;
        }
        if (a.tipo === 'sin_jugar' && b.tipo === 'sin_jugar') {
          planificados.push(sinResultado('Todavía no se jugó', true));
          continue;
        }

        // Quién ganó, desde la celda de i o, si no lo dice, desde la de j.
        const ganadorFila = a.ganador === 'fila' ? i : a.ganador === 'columna' ? j : b.ganador === 'fila' ? j : b.ganador === 'columna' ? i : null;
        const [idI, idJ] = [idDe(z, i), idDe(z, j)];
        let datos: DatosResultado;
        let setsDelAbandono: Marcador[] = [];
        if (a.tipo === 'jugado') {
          const sets: Marcador[] = a.sets.map((s) => ({ gamesA: s.propios, gamesB: s.rival, esSuperTieBreak: s.superTieBreak, tieBreakA: null, tieBreakB: null }));
          datos = { tipo: 'jugado', sets };
        } else if (ganadorFila === null) {
          planificados.push(sinResultado('No se sabe quién ganó'));
          continue;
        } else {
          datos = { tipo: a.tipo === 'walkover' ? 'walkover' : 'abandono', ganadorId: ganadorFila === i ? idI : idJ };
          // Un abandono completado por la auditoría se guarda con sus sets (decisión 166).
          if (a.tipo === 'abandono' && a.setsAGuardar) {
            setsDelAbandono = a.setsAGuardar.map((s) => ({ gamesA: s.propios, gamesB: s.rival, esSuperTieBreak: s.superTieBreak, tieBreakA: null, tieBreakB: null }));
          }
        }

        try {
          const partido = { estado: EstadoPartido.PENDIENTE_COORDINACION, jugadorAId: idI, jugadorBId: idJ, fase: FasePartido.GRUPOS };
          // Los sets completados tienen que pasar las reglas del torneo como un partido jugado.
          if (setsDelAbandono.length > 0) resultadoAGuardar(reglas, partido, { tipo: 'jugado', sets: setsDelAbandono });
          resultadoAGuardar(reglas, partido, datos);
          planificados.push({ ...base, resultado: datos, setsDelAbandono, motivo: null, sinJugar: false });
        } catch (err) {
          if (!(err instanceof ErrorHttp)) throw err;
          planificados.push(sinResultado(Object.values(err.campos ?? {}).join('. ') || 'El resultado no cumple las reglas del torneo'));
        }
      }
    }
  });
  return planificados;
}

// El mismo resultado visto desde el otro jugador: lo que se guarda en un partido cuyo jugador A es el
// de la fila j.
export function darVuelta(resultado: DatosResultado): DatosResultado {
  if (resultado.tipo !== 'jugado') return resultado;
  return {
    tipo: 'jugado',
    sets: resultado.sets.map((s) => ({ ...s, gamesA: s.gamesB, gamesB: s.gamesA, tieBreakA: s.tieBreakB, tieBreakB: s.tieBreakA })),
  };
}

// Los sets de un abandono completado para el partido cuyo jugador A es el de la fila i (o el de la
// fila j), dados vuelta si hace falta.
export function setsDelAbandonoDesde(p: Pick<PartidoPlanificado, 'setsDelAbandono'>, aEsI: boolean): Marcador[] {
  return aEsI ? p.setsDelAbandono : p.setsDelAbandono.map((s) => ({ ...s, gamesA: s.gamesB, gamesB: s.gamesA }));
}

// --- Qué se puede crear y con qué valores ---

const tamanosDe = (torneo: Pick<TorneoDetectado, 'zonas'>) => torneo.zonas.map((z) => z.jugadores.length);

// Los valores con los que arranca el torneo: los de POLENTA, y el Campeonato completo con los mejores
// terceros si la planilla trae esa tabla y con los clasificados no alcanza para llenar el cuadro.
export function valoresPorDefecto(torneo: Pick<TorneoDetectado, 'zonas' | 'mejoresTerceros'>): ValoresDelTorneo {
  const clasificanPorGrupo = 2;
  return {
    crear: true,
    clasificanPorGrupo,
    tieneComplementaria: true,
    completarCampeonato: torneo.mejoresTerceros && entranAlCampeonatoPorElPuestoSiguiente(tamanosDe(torneo), clasificanPorGrupo, true) > 0,
    zonasHasta: null,
    categoria: null,
    etapa: null,
    plazoPorRondaDias: 7,
    plazoGruposDias: 21,
  };
}

// Lo elegido por la organización sobre los valores por defecto.
export function resolverValores(porDefecto: ValoresDelTorneo, config: Partial<ConfigDelTorneo> | undefined): ValoresDelTorneo {
  return {
    crear: config?.crear ?? true,
    clasificanPorGrupo: config?.clasificanPorGrupo ?? porDefecto.clasificanPorGrupo,
    tieneComplementaria: config?.tieneComplementaria ?? porDefecto.tieneComplementaria,
    completarCampeonato: config?.completarCampeonato ?? porDefecto.completarCampeonato,
    zonasHasta: config?.zonasHasta ?? null,
    categoria: config?.categoria ?? null,
    etapa: config?.etapa ?? null,
    plazoPorRondaDias: config?.plazoPorRondaDias ?? porDefecto.plazoPorRondaDias,
    plazoGruposDias: config?.plazoGruposDias ?? porDefecto.plazoGruposDias,
  };
}

// Cómo se llama la edición: la cuenta es la misma que hace la web (está en packages/shared).
export { edicionDelTorneo };

// Lo que impide crear el torneo, de lo que se sabe de la planilla; null si se puede. Que ya exista se
// dice aparte, porque confirmar lo saltea sin frenar al resto.
// Que la planilla no diga la categoría no impide: la organización la elige (decisión 170).
export function impedimentoDelTorneo(torneo: Pick<TorneoDetectado, 'zonas'>, error: string | null): string | null {
  if (error) return 'No se pudo leer la planilla';
  if (torneo.zonas.length === 0) return 'La planilla no tiene zonas';
  if (torneo.zonas.length > 32) return 'Son más de 32 zonas';
  const chicas = torneo.zonas.filter((z) => z.jugadores.length < 3 || z.jugadores.length > 4);
  if (chicas.length > 0) return 'Las zonas tienen que ser de 3 o 4 jugadores';
  const repetido = torneo.zonas.flatMap((z) => z.problemas).find((p) => p.detalle === 'El jugador está en más de una zona');
  if (repetido) return `${repetido.planilla ?? 'Un jugador'} está en más de una zona`;
  return null;
}
