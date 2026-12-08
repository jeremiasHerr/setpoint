import {
  JUGADORES_POR_GRUPO_MAXIMO,
  JUGADORES_POR_GRUPO_MINIMO,
  type DatosConvocatoria,
} from './schemas/torneo';

// Traduce el formato de una convocatoria a lo que el organizador puede evaluar sin hacer
// cuentas: cuántos partidos se juegan y cuándo termina (ver pantallas/organizador/nuevo-torneo).

export type DatosFormato = Pick<
  DatosConvocatoria,
  | 'cantidadGrupos'
  | 'jugadoresPorGrupo'
  | 'clasificanPorGrupo'
  | 'tieneComplementaria'
  | 'completarCampeonato'
  | 'plazoGruposDias'
  | 'plazoPorRondaDias'
  | 'fechaInicio'
>;

export type InstanciaCronograma = {
  nombre: string;
  dias: number;
  // 'AAAA-MM-DD', ambos inclusive. null mientras no haya fecha de inicio.
  desde: string | null;
  hasta: string | null;
};

export type Formato = {
  jugadoresCampeonato: number;
  jugadoresComplementaria: number;
  partidosZona: number;
  partidosCampeonato: number;
  partidosComplementaria: number;
  partidosTotal: number;
  rondas: number;
  duracionDias: number;
  minimoPartidosPorJugador: number;
  cronograma: InstanciaCronograma[];
  fechaFin: string | null;
};

// Todos contra todos en un grupo de n: n × (n − 1) / 2.
const partidosPorGrupo = (jugadoresPorGrupo: number) => (jugadoresPorGrupo * (jugadoresPorGrupo - 1)) / 2;

// Desde la final hacia atrás. Con 32 grupos de 3 clasificados entran 96: 7 rondas.
const NOMBRES_RONDA = ['final', 'semis', 'cuartos', 'octavos', 'dieciseisavos', '32avos', '64avos'];

// En eliminación directa cada partido elimina a uno: con n jugadores son n − 1, haya byes o no.
const partidosDeCuadro = (jugadores: number) => Math.max(jugadores - 1, 0);
const rondasDeCuadro = (jugadores: number) => (jugadores < 2 ? 0 : Math.ceil(Math.log2(jugadores)));

// Suma días a una fecha 'AAAA-MM-DD' en UTC, para que no se corra por zona horaria.
function sumarDias(dia: string, dias: number) {
  const fecha = new Date(`${dia}T00:00:00.000Z`);
  fecha.setUTCDate(fecha.getUTCDate() + dias);
  return fecha.toISOString().slice(0, 10);
}

// El tamaño de zona de un torneo armado afuera (la importación): el de la zona más grande, que es
// la que se llenó; las más chicas no completaron el cupo. Dentro de lo que el formato admite (decisión 180).
export function jugadoresPorGrupoDeLasZonas(tamanos: number[]) {
  const mayor = Math.max(JUGADORES_POR_GRUPO_MINIMO, ...tamanos);
  return Math.min(mayor, JUGADORES_POR_GRUPO_MAXIMO);
}

// Cuántos del puesto siguiente a los clasificados entran al Campeonato para completar la
// potencia de 2 (decisión 164): los que faltan, o todos los disponibles si no alcanzan; los
// lugares que siguen vacíos son byes. 0 si ya es potencia de 2.
export function entranPorElPuestoSiguiente(clasificados: number, disponibles: number) {
  if (clasificados < 2) return 0;
  const lugares = 2 ** Math.ceil(Math.log2(clasificados));
  return Math.min(lugares - clasificados, disponibles);
}

// El interruptor tiene sentido cuando los clasificados de zonas completas no llenan el cuadro y
// queda un puesto siguiente del que completarlo.
export function hacenFaltaMejoresDelPuestoSiguiente(
  cantidadGrupos: number,
  clasificanPorGrupo: number,
  jugadoresPorGrupo: number,
) {
  return (
    clasificanPorGrupo < jugadoresPorGrupo &&
    entranPorElPuestoSiguiente(cantidadGrupos * clasificanPorGrupo, cantidadGrupos) > 0
  );
}

// Con las zonas como quedaron (de 3 o de 4), cuántos entran al Campeonato por el puesto siguiente.
// Si el torneo no lo completa, 0. Es la misma cuenta que arma los cuadros (decisión 164).
export function entranAlCampeonatoPorElPuestoSiguiente(
  tamanosDeZonas: number[],
  clasificanPorGrupo: number,
  completarCampeonato: boolean,
) {
  if (!completarCampeonato) return 0;
  const clasificados = tamanosDeZonas.reduce((suma, tamano) => suma + Math.min(clasificanPorGrupo, tamano), 0);
  const disponibles = tamanosDeZonas.filter((tamano) => tamano > clasificanPorGrupo).length;
  return entranPorElPuestoSiguiente(clasificados, disponibles);
}

// El puesto que sigue a los clasificados, para decirlo: con 2 por zona, "terceros".
const PUESTOS_SIGUIENTES = [
  { plural: 'segundos', singular: 'segundo' },
  { plural: 'terceros', singular: 'tercero' },
  { plural: 'cuartos', singular: 'cuarto' },
  { plural: 'quintos', singular: 'quinto' },
  { plural: 'sextos', singular: 'sexto' },
];
export const puestoSiguiente = (clasificanPorGrupo: number) => PUESTOS_SIGUIENTES[clasificanPorGrupo - 1] ?? PUESTOS_SIGUIENTES[1];

export function calcularFormato(datos: DatosFormato): Formato {
  const clasificados = datos.cantidadGrupos * datos.clasificanPorGrupo;
  const completan = datos.completarCampeonato ? entranPorElPuestoSiguiente(clasificados, datos.cantidadGrupos) : 0;
  const jugadoresCampeonato = clasificados + completan;
  const jugadoresComplementaria = datos.tieneComplementaria
    ? datos.cantidadGrupos * (datos.jugadoresPorGrupo - datos.clasificanPorGrupo) - completan
    : 0;

  const partidosZona = datos.cantidadGrupos * partidosPorGrupo(datos.jugadoresPorGrupo);
  const partidosCampeonato = partidosDeCuadro(jugadoresCampeonato);
  const partidosComplementaria = partidosDeCuadro(jugadoresComplementaria);

  // Los dos cuadros corren en paralelo: manda el más grande.
  const rondas = Math.max(rondasDeCuadro(jugadoresCampeonato), rondasDeCuadro(jugadoresComplementaria));

  const plazos = [
    { nombre: 'grupos', dias: datos.plazoGruposDias },
    ...NOMBRES_RONDA.slice(0, rondas)
      .reverse()
      .map((nombre) => ({ nombre, dias: datos.plazoPorRondaDias })),
  ];

  // Una fecha que no se puede leer (un año de 5 cifras a medio escribir) es como no tenerla: sin
  // esto, sumarDias rompía la página.
  let desde = datos.fechaInicio && !Number.isNaN(Date.parse(`${datos.fechaInicio}T00:00:00.000Z`)) ? datos.fechaInicio : null;
  const cronograma = plazos.map(({ nombre, dias }): InstanciaCronograma => {
    if (desde === null) return { nombre, dias, desde: null, hasta: null };
    const instancia = { nombre, dias, desde, hasta: sumarDias(desde, dias - 1) };
    desde = sumarDias(desde, dias);
    return instancia;
  });

  // Cada jugador juega sus partidos de zona, y uno más si después entra a un cuadro donde haya rival.
  const todosJueganCuadro = jugadoresCampeonato >= 2 && jugadoresComplementaria >= 2;

  return {
    jugadoresCampeonato,
    jugadoresComplementaria,
    partidosZona,
    partidosCampeonato,
    partidosComplementaria,
    partidosTotal: partidosZona + partidosCampeonato + partidosComplementaria,
    rondas,
    duracionDias: datos.plazoGruposDias + rondas * datos.plazoPorRondaDias,
    minimoPartidosPorJugador: datos.jugadoresPorGrupo - 1 + (todosJueganCuadro ? 1 : 0),
    cronograma,
    fechaFin: cronograma.at(-1)?.hasta ?? null,
  };
}
