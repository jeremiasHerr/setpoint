import {
  alConsuelo,
  lugarSiguiente,
  puestoSiguiente,
  type ClaveCuadro,
  type CuadroEliminatorio,
  type EstadoPartido,
  type JugadorDelCuadro,
  type PartidoDelCuadro,
} from '@setpoint/shared';
import { diaCorto, elDiaCorto, elDiaYHora, faltaElResultado } from '../torneos/texto';

// El cuadro consuelo se llama como lo configuró la organización (07 §1.2): cada pantalla recibe el
// nombre en la respuesta de la API. "Campeonato" sigue fijo hasta cerrar la decisión abierta 16.
export const NOMBRE_DEL_PRINCIPAL = 'Campeonato';

export function nombreDelCuadro(cuadro: ClaveCuadro, consuelo: string) {
  return cuadro === 'campeonato' ? NOMBRE_DEL_PRINCIPAL : consuelo;
}

const RONDAS_DESDE_LA_FINAL = ['final', 'semis', 'cuartos', 'octavos'];

// "octavos", "cuartos"... contando desde la final. Más atrás de octavos, el número de ronda.
export function rotuloDeRonda(ronda: number, rondas: number) {
  return RONDAS_DESDE_LA_FINAL[rondas - ronda] ?? `ronda ${ronda}`;
}

// A dónde pasan los que clasifican en las zonas, para decirlo en una frase (decisión 217). Con cuadro
// consuelo, "a Campeonato", que dice a cuál de los dos van; sin él, el cuadro es uno solo y se nombra
// su primera ronda: "a semis". Los mejores del puesto siguiente llenan los byes sin agregar una ronda
// (decisión 164), así que alcanza con los que clasifican por su puesto. Más atrás de octavos, "al cuadro".
export function alPrincipal(zonas: { filas: unknown[] }[], clasificanPorGrupo: number, tieneConsuelo: boolean) {
  if (tieneConsuelo) return `a ${NOMBRE_DEL_PRINCIPAL}`;
  const clasificados = zonas.reduce((suma, zona) => suma + Math.min(clasificanPorGrupo, zona.filas.length), 0);
  const ronda = clasificados < 2 ? undefined : RONDAS_DESDE_LA_FINAL[Math.ceil(Math.log2(clasificados)) - 1];
  if (!ronda) return 'al cuadro';
  return ronda === 'final' ? 'a la final' : `a ${ronda}`;
}

const CON_RESULTADO: EstadoPartido[] = ['jugada', 'walkover', 'abandono'];

export function tieneResultado(partido: PartidoDelCuadro) {
  return CON_RESULTADO.includes(partido.estado);
}

// Lo que va en un lugar del cuadro: un partido, o quien pasa directo donde hubo un bye. null si no
// se sabe quién, que no debería pasar.
export type LugarDelCuadro = { tipo: 'partido'; partido: PartidoDelCuadro } | { tipo: 'pase'; jugador: JugadorDelCuadro } | null;

// Los lugares de una ronda, de arriba hacia abajo: la ronda tiene la mitad que la anterior y la
// final, uno. Donde hubo un bye no hay partido (decisión 023), y el lugar lleva a quien pasa
// directo (decisión 083), para que cada partido siga a la altura de los dos que lo alimentan.
export function lugaresDeLaRonda(cuadro: CuadroEliminatorio, ronda: number): LugarDelCuadro[] {
  const lugares = 2 ** (cuadro.rondas - ronda);
  return Array.from({ length: lugares }, (_, i) => {
    const partido = cuadro.partidos.find((p) => p.ronda === ronda && p.ordenEnRonda === i + 1);
    if (partido) return { tipo: 'partido', partido };
    // Solo la primera ronda tiene lugares sin partido.
    const jugador = ronda === 1 ? quienPasaDirecto(cuadro, i + 1) : null;
    return jugador ? { tipo: 'pase', jugador } : null;
  });
}

// Quien tuvo bye en el lugar `orden` de la primera ronda: ya está en el partido de la segunda al
// que lleva ese lugar, del lado que le toca.
function quienPasaDirecto(cuadro: CuadroEliminatorio, orden: number): JugadorDelCuadro | null {
  const { ordenEnRonda, lado } = lugarSiguiente(orden);
  const siguiente = cuadro.partidos.find((p) => p.ronda === 2 && p.ordenEnRonda === ordenEnRonda);
  return (lado === 'A' ? siguiente?.jugadorA : siguiente?.jugadorB) ?? null;
}

// "pasa directo a semis", "pasa directo a la final".
export function rotuloDelPaseDirecto(rondas: number) {
  const destino = rotuloDeRonda(2, rondas);
  return `pasa directo a ${destino === 'final' || destino.startsWith('ronda') ? 'la ' : ''}${destino}`;
}

export function partidosJugados(cuadro: CuadroEliminatorio) {
  return cuadro.partidos.filter(tieneResultado).length;
}

// La primera ronda con algo por jugar; si ya se jugó todo, la final. Es donde abre el celular.
export function rondaEnCurso(cuadro: CuadroEliminatorio) {
  return cuadro.partidos.find((p) => !tieneResultado(p))?.ronda ?? cuadro.rondas;
}

// La final por jugarse se destaca: con borde noche y franja verde en el cuadro principal, y en gris
// en el consuelo, para que lo primero que se vea sea la final del principal.
export type Destacado = 'principal' | 'consuelo';

// La final, cuando ya se sabe quiénes la juegan y todavía no se jugó.
export function destacadoDe(partido: PartidoDelCuadro, cuadro: CuadroEliminatorio): Destacado | undefined {
  const finalPendiente =
    partido.ronda === cuadro.rondas && partido.jugadorA !== null && partido.jugadorB !== null && !tieneResultado(partido);
  if (!finalPendiente) return undefined;
  return cuadro.cuadro === 'campeonato' ? 'principal' : 'consuelo';
}

type Lado = 'A' | 'B';

// Lo que va a la derecha de cada jugador en la tarjeta. En el cuadro, los sets ganados (design.md
// §8); abierta, los games de cada set. Un W.O. y un abandono lo dicen del lado del ganador.
// Los games de cada set de un lado, para mostrarlos en columnas que se alinean con las del rival.
// null si el partido no tiene sets: sin resultado, W.O. o abandono sin sets (decisión 059).
export function gamesPorSet(partido: PartidoDelCuadro, lado: Lado): number[] | null {
  if (!tieneResultado(partido) || partido.estado === 'walkover' || partido.sets.length === 0) return null;
  return partido.sets.map((set) => (lado === 'A' ? set.gamesA : set.gamesB));
}

export function marcadorDelLado(partido: PartidoDelCuadro, lado: Lado, abierta: boolean): string {
  if (!tieneResultado(partido)) return '—';
  const esGanador = partido.ganadorId === (lado === 'A' ? partido.jugadorA : partido.jugadorB)?.jugadorId;
  if (partido.estado === 'walkover') return esGanador ? 'W.O.' : '';
  // Desde la decisión 059 el abandono no tiene sets; uno importado trae los completados (166).
  if (partido.estado === 'abandono' && (!abierta || partido.sets.length === 0)) return esGanador ? 'ab.' : '';

  const propios = (set: PartidoDelCuadro['sets'][number]) => (lado === 'A' ? set.gamesA : set.gamesB);
  const ajenos = (set: PartidoDelCuadro['sets'][number]) => (lado === 'A' ? set.gamesB : set.gamesA);
  if (abierta) return partido.sets.map(propios).join(' ');
  return String(partido.sets.filter((set) => propios(set) > ajenos(set)).length);
}

// En la página pública, lo que dice un partido sin fecha acordada cuando pasó su plazo: no se
// marca como vencido ni en rojo, porque lo resuelve la organización (decisión 152).
export const PLAZO_CUMPLIDO = 'Plazo cumplido · lo resuelve la organización';

// "dom 22 nov · 11:00" (design.md §8). Sin fecha anotada, "a coordinar"; con el día ya pasado, que falta
// el resultado.
export function cuandoSeJuega(partido: PartidoDelCuadro) {
  if (partido.plazoCumplido) return PLAZO_CUMPLIDO;
  if (!partido.fechaAcordada) return 'a coordinar';
  return faltaElResultado(partido.fechaAcordada) ?? elDiaYHora(partido.fechaAcordada);
}

const claveDelDia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });

// "sáb" y "21 nov", en dos renglones al costado de cada partido de un torneo terminado (decisión 222).
export function diaDelPartido(fechaHora: string) {
  return { semana: elDiaCorto(fechaHora).split(' ')[0], dia: diaCorto(claveDelDia.format(new Date(fechaHora))) };
}

// La final de un cuadro y quién la ganó. undefined mientras no esté.
export const finalDe = (cuadro: CuadroEliminatorio) => cuadro.partidos.find((p) => p.ronda === cuadro.rondas);

export const ganadorDe = (partido: PartidoDelCuadro | undefined) =>
  [partido?.jugadorA, partido?.jugadorB].find((j) => j && j.jugadorId === partido?.ganadorId) ?? null;

const PRIMEROS = ['', 'el primero', 'los dos primeros', 'los tres primeros', 'los cuatro primeros'];

// La bajada de la página, con el formato del torneo.
// Con completan > 0, los mejores del puesto siguiente entran a Campeonato (decisión 164).
export function bajada(cuadros: CuadroEliminatorio[], clasificadosPorGrupo: number, consuelo: string, completan = 0) {
  const primeros = PRIMEROS[clasificadosPorGrupo] ?? `los ${clasificadosPorGrupo} primeros`;
  const puesto = puestoSiguiente(clasificadosPorGrupo);
  const mejores = completan === 1 ? `el mejor ${puesto.singular}` : `los ${completan} mejores ${puesto.plural}`;
  const van = clasificadosPorGrupo === 1 && completan === 0 ? 'va' : 'van';
  const quienes = completan > 0 ? `${primeros} de cada zona y ${mejores}` : `${primeros} de cada zona`;
  if (cuadros.length < 2) return `Al cuadro ${van} ${quienes}.`;
  return `Corren en paralelo. Nadie queda afuera de la fase de grupos: ${quienes} ${van} a ${NOMBRE_DEL_PRINCIPAL}${completan > 0 ? ',' : ''} y el resto ${alConsuelo(consuelo)}.`;
}
