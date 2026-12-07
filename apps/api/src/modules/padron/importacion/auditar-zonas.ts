// Auditoría de la planilla de zonas: contrasta lo que interpretó la IA con la grilla escrita y con la
// cuenta del sistema. El schema garantiza la forma; esto verifica que cada marcador esté en su celda,
// que los dos lados de cada cruce cuenten lo mismo y que los totales sean los que da el código de las
// zonas reales. Lógica pura: no llama a la IA ni toca la base.
import type {
  CeldaDeZona,
  CriterioDesempate,
  CeldaLeida,
  JugadorDeZona,
  ProblemaDeZona,
  RespuestaZonas,
  SetLeido,
  TotalDeFila,
  TotalesDeFila,
  ZonaDetectada,
} from '@setpoint/shared';
import { tablaDeZona, type FilaDeTabla, type PartidoDeLaTabla } from '../../competencia/clasificacion';
import { normalizar } from './entre-hojas';
import { celdasNumeradas, type Grilla, type ZonaDeGrilla } from './leer-grilla-zonas';

export type AuditoriaZonas = {
  // Problemas de toda la respuesta (la forma, las celdas que faltan): se reintentan con feedback.
  globales: string[];
  zonas: ZonaDetectada[];
};

type Marcador = [number, number];
type Marcas = { sets: Marcador[]; wo: boolean; ganoG: boolean; perdioP: boolean; sobrante: string };

const SET = /(\d+)\s*\/\s*(\d+)/g;

// Lo que está escrito en una celda: los sets y las marcas "Wo", "(g)" y "(P)".
export function leerMarcas(texto: string): Marcas {
  return {
    sets: [...texto.matchAll(SET)].map((m) => [Number(m[1]), Number(m[2])] as Marcador),
    wo: /\bwo\b/i.test(texto),
    ganoG: /\(g\)/i.test(texto),
    perdioP: /\(p\)/i.test(texto),
    sobrante: texto.replace(SET, '').replace(/\bwo\b/gi, '').replace(/\(g\)/gi, '').replace(/\(p\)/gi, '').trim(),
  };
}

const conMarca = (m: Marcas) => m.wo || m.ganoG || m.perdioP;
const comoTexto = (sets: { propios: number; rival: number }[]) => sets.map((s) => `${s.propios}/${s.rival}`).join(' ');

// Un set común termina 6-0 a 6-4, 7-5 o 7-6; el super tie-break, 10 a lo sumo 9 (02-dominio.md §5).
const setValido = ([a, b]: Marcador) => {
  const [may, men] = a >= b ? [a, b] : [b, a];
  return (may === 6 && men <= 4) || (may === 7 && (men === 5 || men === 6));
};
const superValido = ([a, b]: Marcador) => Math.max(a, b) === 10 && Math.min(a, b) <= 9;

// Cómo cuenta POLENTA un abandono en sus totales: completa lo que faltaba a favor de quien siguió
// (decisión 166). El set sin terminar, a 6 contra los games del otro (7-5 o 7-6 si tenía 5 o 6); si
// quedan un set para cada uno, un super tie-break 10-0; si fue en el primer set, el segundo 6-0.
// Los sets van desde el jugador i, y `ganadorEsI` dice quién siguió. null si no se puede completar
// con sets que pasen las reglas.
function completarAbandono(sets: Marcador[], ganadorEsI: boolean): Marcador[] | null {
  const g = ganadorEsI ? 0 : 1;
  const delGanador = (propio: number, otro: number): Marcador => (g === 0 ? [propio, otro] : [otro, propio]);
  const completo: Marcador[] = [];
  for (const [k, set] of sets.entries()) {
    if (k === 2) {
      if (!superValido(set)) return null;
      completo.push(set);
    } else if (setValido(set)) {
      completo.push(set);
    } else {
      // Solo el último set puede estar sin terminar.
      if (k !== sets.length - 1 || Math.max(...set) > 6) return null;
      const rival = set[1 - g];
      completo.push(delGanador(rival <= 4 ? 6 : 7, rival));
    }
  }
  const ganados = () => completo.filter((s) => s[g] > s[1 - g]).length;
  const perdidos = () => completo.filter((s) => s[g] < s[1 - g]).length;
  if (completo.length === 0 || perdidos() > 1) return null;
  if (completo.length === 1 && ganados() === 1) completo.push(delGanador(6, 0));
  else if (completo.length === 2 && ganados() === 1 && perdidos() === 1) completo.push(delGanador(10, 0));
  const termina = (completo.length === 2 && ganados() === 2) || (completo.length === 3 && ganados() === 2 && perdidos() === 1);
  return termina ? completo : null;
}

const entero = (texto: string | null) => (texto !== null && /^-?\d+$/.test(texto.trim()) ? Number(texto) : null);
const enTexto = (n: number | null) => (n === null ? null : String(n));
// Los nombres se comparan por sus palabras, en cualquier orden y sin coma: "Ruiz, Ana" y
// "Ana Ruiz" son el mismo.
const palabras = (texto: string) => normalizar(texto).replace(/[,.]/g, ' ').split(/\s+/).filter(Boolean).sort().join(' ');

const TOTALES: TotalDeFila[] = ['partidosGanados', 'difSets', 'difGames', 'puesto'];
const ESTADO_DEL_PARTIDO = { jugado: 'JUGADA', walkover: 'WALKOVER', abandono: 'ABANDONO' } as const;

type Cruce = {
  i: number;
  j: number;
  tipo: 'jugado' | 'walkover' | 'abandono';
  // Índice del jugador que ganó, o null si todavía no se sabe.
  ganador: number | null;
  // Los sets desde el jugador i, tal como se interpretaron.
  sets: Marcador[];
  // Solo en un abandono que se guarda con los sets completados (decisión 166), desde el jugador i.
  completado: Marcador[] | null;
};

function auditarZona(
  zona: ZonaDeGrilla,
  z: number,
  respuesta: RespuestaZonas,
  interpretadas: Map<number, CeldaLeida>,
  idsDeCeldas: Map<string, number>,
  zonasDelNombre: Map<string, Set<number>>,
): ZonaDetectada {
  const n = zona.encabezado.length;
  const problemas: ProblemaDeZona[] = [];
  const delaCelda = new Map<string, string>();
  const problema = (
    fila: number | null,
    columna: number | null,
    total: TotalDeFila | null,
    detalle: string,
    planilla: string | null = null,
    sistema: string | null = null,
  ) => {
    problemas.push({ fila, columna, total, detalle, planilla, sistema });
    if (fila !== null && columna !== null && total === null && !delaCelda.has(`${fila},${columna}`)) delaCelda.set(`${fila},${columna}`, detalle);
  };

  // --- C5, estructura ---
  if (n < 3 || n > 4) problema(null, null, null, `La zona tiene ${n} jugadores: las zonas son de 3 o 4`);
  if (zona.filas.length !== n) problema(null, null, null, `El encabezado tiene ${n} jugadores y la zona ${zona.filas.length} renglones`);
  const filas = zona.encabezado.map((_, i) => zona.filas[i] ?? { nombre: '', celdas: zona.encabezado.map(() => null), totales: TOTALES.map(() => null) });
  zona.encabezado.forEach((nombre, i) => {
    if (palabras(nombre) !== palabras(filas[i].nombre)) {
      problema(i, null, null, 'El nombre del encabezado no coincide con el del renglón', nombre, filas[i].nombre);
    }
    if ((zonasDelNombre.get(palabras(nombre))?.size ?? 0) > 1) problema(i, null, null, 'El jugador está en más de una zona', nombre);
  });

  // --- Lo que leyó la IA de los jugadores y de la zona ---
  const leida = respuesta.zonas.find((l) => l.zona === z);
  if (leida?.letra && zona.letra && leida.letra.trim().toUpperCase() !== zona.letra) {
    problema(null, null, null, 'La letra que leyó la IA no es la de la planilla', zona.letra, leida.letra);
  }
  const nombres = zona.encabezado.map((enLaPlanilla, i) => {
    const j = leida?.jugadores.filter((l) => l.fila === i) ?? [];
    if (j.length !== 1) {
      problema(i, null, null, j.length === 0 ? 'La IA no devolvió al jugador' : 'La IA devolvió al jugador más de una vez');
      return { nombre: '', apellido: enLaPlanilla, leido: undefined };
    }
    const { nombre, apellido } = j[0];
    if (palabras(`${nombre} ${apellido}`) !== palabras(enLaPlanilla)) {
      problema(i, null, null, 'El nombre que leyó la IA no es el de la planilla', enLaPlanilla, `${nombre} ${apellido}`);
    }
    return { nombre, apellido, leido: j[0] };
  });

  // --- Totales de la planilla: los escritos, y los que copió la IA ---
  const planilla: TotalesDeFila[] = filas.map((fila, i) => {
    const totales = {} as TotalesDeFila;
    TOTALES.forEach((total, k) => {
      const texto = fila.totales[k];
      const valor = entero(texto);
      totales[total] = valor;
      if (valor === null) problema(i, null, total, texto === null ? 'Falta el total' : 'El total no es un número', texto);
      const copiado = nombres[i].leido?.[total];
      if (nombres[i].leido && copiado !== valor) {
        problema(i, null, total, 'La IA leyó un total distinto del escrito', enTexto(valor), enTexto(copiado ?? null));
      }
    });
    return totales;
  });

  // --- Celdas: C1 (cada marcador está escrito) y C2 (los dos lados cuentan lo mismo) ---
  const celda = (i: number, j: number) => {
    const texto = filas[i].celdas[j];
    if (texto === null) return null;
    const id = idsDeCeldas.get(`${z},${i},${j}`)!;
    return { texto, marcas: leerMarcas(texto), interpretada: interpretadas.get(id) };
  };

  for (let i = 0; i < n; i++) {
    if (filas[i].celdas[i] !== null) problema(i, i, null, 'La diagonal tiene un resultado', filas[i].celdas[i]);
    for (let j = 0; j < n; j++) {
      const c = i === j ? null : celda(i, j);
      if (!c) continue;
      const { texto, marcas, interpretada } = c;
      if (marcas.sobrante !== '') problema(i, j, null, 'La celda tiene texto que no es un resultado', texto);
      if (marcas.sets.length === 0 && !conMarca(marcas)) problema(i, j, null, 'La celda no tiene ningún set', texto);
      if (!interpretada) {
        problema(i, j, null, 'La IA no interpretó la celda', texto);
        continue;
      }
      // C1: cada marcador interpretado está escrito en el texto de su celda.
      const escrito = marcas.sets.map(([a, b]) => `${a}/${b}`).join(' ');
      if (comoTexto(interpretada.sets) !== escrito) {
        problema(i, j, null, 'El marcador que leyó la IA no está escrito en la celda', texto, comoTexto(interpretada.sets));
      }
      if (interpretada.sets.some((s, k) => s.superTieBreak !== (k === 2))) {
        problema(i, j, null, 'Solo el tercer set puede ser un super tie-break', texto);
      }
      if (interpretada.tipo === 'sin_jugar') problema(i, j, null, 'La celda tiene un resultado y la IA la leyó como sin jugar', texto);
      if (interpretada.tipo === 'jugado' && conMarca(marcas)) {
        problema(i, j, null, 'La celda tiene una marca (Wo, g o P) y la IA la leyó como un partido jugado', texto);
      }
    }
  }

  // Cada cruce una sola vez, con los dos lados.
  const cruces: Cruce[] = [];
  // Lo que dice el modelo cuando el texto y la planilla no alcanzan para saber quién ganó.
  const segunLaIA = new Map<Cruce, number>();
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const a = celda(i, j);
      const b = celda(j, i);
      if (!a && !b) continue; // sin jugar
      if (!a || !b) {
        const [fila, columna, otra] = a ? [j, i, a] : [i, j, b!];
        problema(fila, columna, null, 'La celda está vacía y la de enfrente tiene un resultado', null, otra.texto);
        continue;
      }
      if (!a.interpretada || !b.interpretada) continue;
      const ia = a.interpretada;
      const ib = b.interpretada;

      // C2: los sets de (i, j) dados vuelta son los de (j, i).
      const espejo = ia.sets.length === ib.sets.length && ia.sets.every((s, k) => s.propios === ib.sets[k].rival && s.rival === ib.sets[k].propios);
      if (!espejo) problema(i, j, null, 'Los dos lados del cruce no cuentan lo mismo', a.texto, b.texto);

      // La marca de cualquiera de los dos lados vale para el partido: que falte de un lado no es un problema.
      // Si es W.O. o abandono lo dicen las marcas escritas, y se leen con código: sin "Wo", "(g)" ni "(P)"
      // en ninguna de las dos celdas, el partido se jugó, aunque la IA lea un 6/0 6/0 como W.O. (eval del
      // 29-11). El tipo es del cruce, el mismo para los dos lados: la celda del que perdió un W.O. suele no
      // tener la marca.
      const marcaDelPartido = conMarca(a.marcas) || conMarca(b.marcas);
      const tipos = new Set(marcaDelPartido ? [ia.tipo, ib.tipo].filter((t) => t === 'walkover' || t === 'abandono') : []);
      if (tipos.size > 1) problema(i, j, null, 'Un lado se leyó como W.O. y el otro como abandono', `${a.texto} / ${b.texto}`);
      const tipo = tipos.has('abandono') ? 'abandono' : tipos.has('walkover') ? 'walkover' : 'jugado';
      const sets = ia.sets.map((s): Marcador => [s.propios, s.rival]);

      if (tipo === 'jugado') {
        const malo = sets.findIndex((s, k) => !(k === 2 ? superValido(s) : setValido(s)));
        if (malo >= 0) problema(i, j, null, `El set ${malo + 1} (${sets[malo][0]}/${sets[malo][1]}) no es un resultado posible`, a.texto);
        const [gi, gj] = [sets.filter(([x, y]) => x > y).length, sets.filter(([x, y]) => y > x).length];
        // Mejor de 3: dos sets, o tres con uno para cada uno antes del super tie-break.
        const termina = (sets.length === 2 && (gi === 2 || gj === 2)) || (sets.length === 3 && Math.max(gi, gj) === 2);
        if (!termina) problema(i, j, null, 'El partido no termina como un mejor de 3 sets', a.texto);
      }

      // Quién ganó: primero lo que dice el texto, y si no lo dice, la columna de partidos ganados.
      const delTexto = (c: typeof a): 'fila' | 'columna' | null => {
        const ci = c.interpretada!;
        if (c.marcas.ganoG) return 'fila';
        if (c.marcas.perdioP) return 'columna';
        if (tipo === 'jugado') {
          const mios = ci.sets.filter((s) => s.propios > s.rival).length;
          const suyos = ci.sets.filter((s) => s.rival > s.propios).length;
          return mios >= 2 ? 'fila' : suyos >= 2 ? 'columna' : null;
        }
        if (tipo === 'walkover') {
          const propios = ci.sets.reduce((s, x) => s + x.propios, 0);
          const rival = ci.sets.reduce((s, x) => s + x.rival, 0);
          return propios === rival ? null : propios > rival ? 'fila' : 'columna';
        }
        return null;
      };
      const comoIndice = (lado: 'fila' | 'columna' | null, propio: number, otro: number) => (lado === null ? null : lado === 'fila' ? propio : otro);
      const porA = comoIndice(delTexto(a), i, j);
      const porB = comoIndice(delTexto(b), j, i);
      let ganador = porA ?? porB;
      if (porA !== null && porB !== null && porA !== porB) {
        problema(i, j, null, 'Los dos lados del cruce dicen que ganó cada uno', a.texto, b.texto);
        ganador = null;
      }
      const cruce: Cruce = { i, j, tipo, ganador, sets, completado: null };
      cruces.push(cruce);

      const dijeronIA = [comoIndice(ia.ganador, i, j), comoIndice(ib.ganador, j, i)];
      if (ganador === null) {
        const deLaIA = dijeronIA.filter((x): x is number => x !== null);
        if (deLaIA.length > 0 && new Set(deLaIA).size === 1) segunLaIA.set(cruce, deLaIA[0]);
      } else if (dijeronIA.some((x) => x !== null && x !== ganador)) {
        problema(i, j, null, 'La IA leyó otro ganador del que dice la celda', `${a.texto} / ${b.texto}`);
      }
    }
  }

  // Sin el texto, el ganador sale de los partidos ganados de la planilla: quien ya sumó todos los que
  // dice no ganó ninguno de los que quedan, y quien necesita todos los que quedan los ganó. Es el caso
  // de "6/3 4/6 Wo" (un set para cada uno), que no dice quién siguió.
  let cambio = true;
  while (cambio) {
    cambio = false;
    for (let p = 0; p < n; p++) {
      const total = planilla[p].partidosGanados;
      if (total === null) continue;
      const pendientes = cruces.filter((c) => c.ganador === null && (c.i === p || c.j === p));
      if (pendientes.length === 0) continue;
      const faltan = total - cruces.filter((c) => c.ganador === p).length;
      if (faltan !== 0 && faltan !== pendientes.length) continue;
      for (const c of pendientes) c.ganador = faltan === 0 ? (c.i === p ? c.j : c.i) : p;
      cambio = true;
    }
  }
  for (const c of cruces) {
    if (c.ganador !== null) continue;
    const deLaIA = segunLaIA.get(c);
    if (deLaIA !== undefined) c.ganador = deLaIA;
    else problema(c.i, c.j, null, 'No se sabe quién ganó el partido');
  }

  // --- C3: los totales con el código de las zonas reales ---
  // El criterio 7 (ranking al inicio del torneo) todavía no tiene siembra: se usa el orden de los
  // renglones de la planilla, que es el único orden que hay.
  const integrantes = filas.map((_, i) => ({ jugadorId: i, posicionSiembra: i + 1 }));
  const calcular = (): FilaDeTabla[] => {
    const partidos: PartidoDeLaTabla[] = cruces
      .filter((c) => c.ganador !== null)
      .map((c) => ({
        jugadorAId: c.i,
        jugadorBId: c.j,
        ganadorId: c.ganador,
        estado: ESTADO_DEL_PARTIDO[c.tipo],
        // Un W.O. no guarda sets (decisión 016). Un abandono, solo los completados (decisión 166);
        // sin ellos se cuenta 6-0 6-0 (decisión 059).
        sets: (c.tipo === 'jugado' ? c.sets : c.completado ?? []).map(([gamesA, gamesB], k) => ({ gamesA, gamesB, esSuperTieBreak: k === 2 })),
      }));
    const tabla = tablaDeZona(integrantes, partidos);
    return filas.map((_, i) => tabla.find((t) => t.jugadorId === i)!);
  };
  const totales = (f: FilaDeTabla): TotalesDeFila => ({
    partidosGanados: f.partidosGanados,
    difSets: f.setsGanados - f.setsPerdidos,
    difGames: f.gamesGanados - f.gamesPerdidos,
    puesto: f.posicion,
  });

  // Un abandono se guarda como lo cuenta la planilla (completado) si esa forma explica la Dif SET y la
  // Dif game, juntas, de alguno de los dos jugadores. Si no, se guarda sin sets, como Cargar resultado (059).
  for (const c of cruces) {
    if (c.tipo !== 'abandono' || c.ganador === null) continue;
    c.completado = completarAbandono(c.sets, c.ganador === c.i);
    if (!c.completado) continue;
    const con = calcular().map(totales);
    const explica = [c.i, c.j].some((f) => planilla[f].difSets !== null && planilla[f].difGames !== null && planilla[f].difSets === con[f].difSets && planilla[f].difGames === con[f].difGames);
    if (!explica) c.completado = null;
  }
  const delSistema = calcular();
  const sistema = delSistema.map(totales);

  filas.forEach((_, i) => {
    const p = planilla[i];
    const s = sistema[i];
    if (p.partidosGanados !== null && p.partidosGanados !== s.partidosGanados) {
      problema(i, null, 'partidosGanados', 'Los partidos ganados no coinciden con los resultados', String(p.partidosGanados), String(s.partidosGanados));
    }
    if (p.difSets !== null && p.difSets !== s.difSets) problema(i, null, 'difSets', 'La Dif SET no coincide con los resultados', String(p.difSets), String(s.difSets));
    if (p.difGames !== null && p.difGames !== s.difGames) problema(i, null, 'difGames', 'La Dif game no coincide con los resultados', String(p.difGames), String(s.difGames));
    if (p.puesto !== null && p.puesto !== s.puesto) {
      problema(i, null, 'puesto', 'El puesto de la planilla no es el que da la cascada de desempates', String(p.puesto), String(s.puesto));
    }
  });

  // --- C4: lo que tiene que sumar cada zona ---
  const suma = (total: TotalDeFila) => planilla.reduce((acc, f) => acc + (f[total] ?? 0), 0);
  for (const total of ['difSets', 'difGames'] as const) {
    if (suma(total) !== 0) problema(null, null, total, `La ${total === 'difSets' ? 'Dif SET' : 'Dif game'} de la zona tiene que sumar 0`, String(suma(total)), '0');
  }
  if (suma('partidosGanados') !== cruces.length) {
    problema(null, null, 'partidosGanados', 'Los partidos ganados tienen que sumar los partidos jugados de la zona', String(suma('partidosGanados')), String(cruces.length));
  }

  // --- La vista: la matriz de celdas y los jugadores ---
  const celdas = filas.map((_, i) =>
    filas.map((__, j): CeldaDeZona | null => {
      if (i === j) return null;
      const c = celda(i, j);
      const motivo = delaCelda.get(`${i},${j}`) ?? null;
      if (!c) return { texto: '', tipo: 'sin_jugar', sets: [], setsAGuardar: null, ganador: null, problema: motivo };
      const cruce = cruces.find((x) => (x.i === i && x.j === j) || (x.i === j && x.j === i));
      const ganador = cruce?.ganador == null ? null : cruce.ganador === i ? 'fila' : 'columna';
      // El tipo del cruce, no el de la celda: así los dos lados dicen lo mismo (ver arriba).
      const aGuardar = cruce?.completado
        ? cruce.completado.map(([a, b], k): SetLeido => ({ propios: cruce.i === i ? a : b, rival: cruce.i === i ? b : a, superTieBreak: k === 2 }))
        : null;
      return { texto: c.texto, tipo: cruce?.tipo ?? c.interpretada?.tipo ?? 'jugado', sets: c.interpretada?.sets ?? [], setsAGuardar: aGuardar, ganador, problema: motivo };
    }),
  );
  const jugadores = zona.encabezado.map((enLaPlanilla, i): JugadorDeZona => ({
    enLaPlanilla,
    nombre: nombres[i].nombre,
    apellido: nombres[i].apellido,
    planilla: planilla[i],
    sistema: sistema[i],
    tabla: {
      partidosJugados: delSistema[i].partidosJugados,
      setsGanados: delSistema[i].setsGanados,
      setsPerdidos: delSistema[i].setsPerdidos,
      gamesGanados: delSistema[i].gamesGanados,
      gamesPerdidos: delSistema[i].gamesPerdidos,
      desempateConElSiguiente: (delSistema[i].desempateConElSiguiente?.toLowerCase() ?? null) as CriterioDesempate | null,
    },
  }));

  return {
    letra: zona.letra ?? leida?.letra?.trim().toUpperCase() ?? null,
    estado: problemas.length === 0 ? 'segura' : 'para_revisar',
    jugadores,
    celdas,
    partidos: (n * (n - 1)) / 2,
    jugados: cruces.length,
    problemas,
  };
}

export function auditarZonas(grilla: Grilla, respuesta: RespuestaZonas): AuditoriaZonas {
  const globales: string[] = [];
  if (!respuesta.esPlanillaDeZonas) globales.push(`Dijiste que no es una planilla de zonas (${respuesta.motivo ?? 'sin motivo'}), pero tiene ${grilla.zonas.length} zonas`);
  if (grilla.zonas.length === 0) globales.push('La planilla no tiene ninguna zona');

  // Las zonas del pedido, cada una una vez.
  const numeros = respuesta.zonas.map((z) => z.zona);
  const sinDevolver = grilla.zonas.map((_, z) => z).filter((z) => !numeros.includes(z));
  const sobran = [...new Set(numeros.filter((z) => z < 0 || z >= grilla.zonas.length))];
  const repetidas = [...new Set(numeros.filter((z, k) => numeros.indexOf(z) !== k))];
  if (sinDevolver.length > 0) globales.push(`Faltan las zonas ${sinDevolver.join(', ')}`);
  if (sobran.length > 0) globales.push(`Devolviste zonas que no están en el pedido: ${sobran.join(', ')}`);
  if (repetidas.length > 0) globales.push(`Devolviste más de una vez las zonas ${repetidas.join(', ')}`);

  // Las celdas del pedido, cada una una vez.
  const numeradas = celdasNumeradas(grilla);
  const idsDeCeldas = new Map(numeradas.map((c) => [`${c.zona},${c.fila},${c.columna}`, c.id]));
  const interpretadas = new Map<number, CeldaLeida>();
  const idsRepetidos: number[] = [];
  for (const c of respuesta.celdas) {
    if (interpretadas.has(c.id)) idsRepetidos.push(c.id);
    interpretadas.set(c.id, c);
  }
  const existentes = new Set(numeradas.map((c) => c.id));
  const faltan = numeradas.filter((c) => !interpretadas.has(c.id)).map((c) => c.id);
  const desconocidas = [...interpretadas.keys()].filter((id) => !existentes.has(id));
  const muestra = (ids: number[]) => ids.slice(0, 10).join(', ') + (ids.length > 10 ? ` y ${ids.length - 10} más` : '');
  if (faltan.length > 0) globales.push(`Faltan las celdas ${muestra(faltan)}`);
  if (desconocidas.length > 0) globales.push(`Devolviste celdas que no están en el pedido: ${muestra(desconocidas)}`);
  if (idsRepetidos.length > 0) globales.push(`Devolviste más de una vez las celdas ${muestra(idsRepetidos)}`);

  // Quién está en qué zona, para detectar al que aparece en dos.
  const zonasDelNombre = new Map<string, Set<number>>();
  grilla.zonas.forEach((zona, z) =>
    zona.encabezado.forEach((nombre) => {
      const clave = palabras(nombre);
      zonasDelNombre.set(clave, (zonasDelNombre.get(clave) ?? new Set()).add(z));
    }),
  );

  const zonas = grilla.zonas.map((zona, z) => auditarZona(zona, z, respuesta, interpretadas, idsDeCeldas, zonasDelNombre));
  return { globales, zonas };
}
