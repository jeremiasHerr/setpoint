// Eval de la importación: corre las planillas de tests/fixtures contra la API real y
// compara con su .esperado.json. Cuesta ~$0,10 por corrida.
// Cada planilla usa el padrón, las etapas y las categorías de padron.json, salvo que tenga su
// propio <nombre>.contexto.json (por ejemplo, un circuito recién registrado, sin nada cargado).
// Si el .esperado.json trae categoria y etapas, también se compara lo detectado (decisión 011).
// Un libro de varias hojas trae { hojas: [...] }, un esperado por hoja en el orden del libro: cada
// hoja se procesa por separado, como en la API (decisión 012).
// Un .pdf o un .txt se lee con el mismo lector que la API: el texto, como si se hubiera pegado, con
// el nombre "Texto pegado" (decisión 141).
// Uso: npm run eval:importacion -w apps/api
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import { leerPdf } from '../src/modules/padron/importacion/leer-pdf';
import { leerHojas } from '../src/modules/padron/importacion/leer-planilla';
import { leerTexto } from '../src/modules/padron/importacion/leer-texto';
import { costoUsd, MODELO_IMPORTACION } from '../src/lib/ia';
import { procesarHoja } from '../src/modules/padron/importacion/procesar-planilla';

const HOY = new Date('2026-10-05');

type Casillero = { etapa: string; anio: number; puntos: number };
type JugadorEsperado = { fila: number; casilleros: Casillero[]; acumulado: number | null; coincideCon: number | null };
type Esperado = { esPlanillaDeJugadores: boolean; categoria?: string | null; etapas?: string[]; jugadores: JugadorEsperado[] };
type Contexto = { jugadores: { id: number; nombre: string; apellido: string }[]; etapas: string[]; categorias: string[] };

const CATEGORIAS = ['Segunda', 'Tercera'];
const FORMATOS = /\.(xlsx|pdf|txt)$/;

type Comparacion = { aciertos: number; total: number; diferencias: string[] };

function comparar(esperado: Esperado, obtenido: Esperado, etapas: string[]): Comparacion {
  const c: Comparacion = { aciertos: 0, total: 0, diferencias: [] };
  const chequear = (ok: boolean, diferencia: string) => {
    c.total++;
    if (ok) c.aciertos++;
    else c.diferencias.push(diferencia);
  };

  chequear(
    esperado.esPlanillaDeJugadores === obtenido.esPlanillaDeJugadores,
    `esPlanillaDeJugadores: esperaba ${esperado.esPlanillaDeJugadores}, vino ${obtenido.esPlanillaDeJugadores}`,
  );
  if (esperado.categoria !== undefined) {
    chequear(esperado.categoria === obtenido.categoria, `categoria: esperaba ${esperado.categoria}, vino ${obtenido.categoria}`);
  }
  if (esperado.etapas !== undefined) {
    const texto = (etapas?: string[]) => (etapas ?? []).join(', ');
    chequear(texto(esperado.etapas) === texto(obtenido.etapas), `etapas: esperaba ${texto(esperado.etapas)}, vino ${texto(obtenido.etapas)}`);
  }
  chequear(
    esperado.jugadores.length === obtenido.jugadores.length,
    `cantidad de jugadores: esperaba ${esperado.jugadores.length}, vinieron ${obtenido.jugadores.length}`,
  );

  const obtenidos = new Map(obtenido.jugadores.map((j) => [j.fila, j]));
  for (const e of esperado.jugadores) {
    const o = obtenidos.get(e.fila);
    obtenidos.delete(e.fila);
    if (!o) {
      // Una fila que falta cuenta como error en todos sus campos.
      const campos = etapas.length + 2;
      c.total += campos;
      c.diferencias.push(`fila ${e.fila}: falta (${campos} campos)`);
      continue;
    }
    for (const etapa of etapas) {
      const pe = e.casilleros.find((x) => x.etapa === etapa);
      const po = o.casilleros.find((x) => x.etapa === etapa);
      const texto = (x?: Casillero) => (x ? `${x.puntos} (${x.anio})` : 'nada');
      chequear(
        pe?.puntos === po?.puntos && pe?.anio === po?.anio,
        `fila ${e.fila} ${etapa}: esperaba ${texto(pe)}, vino ${texto(po)}`,
      );
    }
    chequear(e.acumulado === o.acumulado, `fila ${e.fila} acumulado: esperaba ${e.acumulado}, vino ${o.acumulado}`);
    chequear(e.coincideCon === o.coincideCon, `fila ${e.fila} coincideCon: esperaba ${e.coincideCon}, vino ${o.coincideCon}`);
  }
  for (const fila of obtenidos.keys()) {
    c.total++;
    c.diferencias.push(`fila ${fila}: sobra`);
  }
  return c;
}

async function main() {
  const carpeta = join(__dirname, '../tests/fixtures');
  const padron = JSON.parse(readFileSync(join(carpeta, 'padron.json'), 'utf-8'));
  // Las planillas de zonas (NN-zonas-*) tienen su propio eval: eval-zonas.ts.
  const planillas = readdirSync(carpeta).filter((f) => FORMATOS.test(f) && !f.includes('-zonas-')).sort();

  const total = { aciertos: 0, total: 0, entrada: 0, salida: 0, segundos: 0 };

  for (const planilla of planillas) {
    const nombre = planilla.replace(FORMATOS, '');
    const leido: Esperado | { hojas: Esperado[] } = JSON.parse(readFileSync(join(carpeta, `${nombre}.esperado.json`), 'utf-8'));
    const esperados = 'hojas' in leido ? leido.hojas : [leido];
    const propio = join(carpeta, `${nombre}.contexto.json`);
    const contexto: Contexto = existsSync(propio)
      ? JSON.parse(readFileSync(propio, 'utf-8'))
      : { jugadores: padron.jugadores, etapas: padron.etapas, categorias: CATEGORIAS };
    const contenido = readFileSync(join(carpeta, planilla));
    const formato = extname(planilla);
    const hojas = formato === '.pdf'
      ? [{ nombre: '', filas: await leerPdf(contenido) }]
      : formato === '.txt'
        ? [{ nombre: '', filas: leerTexto(contenido.toString('utf8')) }]
        : leerHojas(contenido);
    const archivo = formato === '.txt' ? 'Texto pegado' : planilla;

    for (const [i, esperado] of esperados.entries()) {
    const hoja = hojas[i] ?? { nombre: '(falta la hoja)', filas: [] };
    const inicio = Date.now();
    const resultado = await procesarHoja(hoja, {
      archivo,
      padron: contexto.jugadores,
      etapas: contexto.etapas,
      categorias: contexto.categorias,
      hoy: HOY,
    });
    const segundos = (Date.now() - inicio) / 1000;

    const obtenido: Esperado = resultado.ok ? resultado.respuesta : { esPlanillaDeJugadores: false, jugadores: [] };
    const c = comparar(esperado, obtenido, esperado.etapas ?? contexto.etapas);

    total.aciertos += c.aciertos;
    total.total += c.total;
    total.entrada += resultado.tokens.entrada;
    total.salida += resultado.tokens.salida;
    total.segundos += segundos;

    console.log(`\n── ${nombre}${esperados.length > 1 ? ` · ${hoja.nombre}` : ''}`);
    console.table({
      aciertos: `${c.aciertos} / ${c.total}`,
      intentos: resultado.intentos,
      tokens: `${resultado.tokens.entrada} entrada · ${resultado.tokens.salida} salida`,
      segundos: segundos.toFixed(1),
    });
    if (!resultado.ok) console.log(`  ERROR: ${resultado.error}`);
    for (const d of c.diferencias) console.log(`  ≠ ${d}`);
    for (const p of resultado.auditoria?.porFila ?? []) console.log(`  ⚠ auditoría: ${p.detalle}`);
    }
  }

  const costo = costoUsd(total, MODELO_IMPORTACION);
  console.log('\n══ Total');
  console.table({
    aciertos: `${total.aciertos} / ${total.total} (${((100 * total.aciertos) / total.total).toFixed(1)} %)`,
    tokens: `${total.entrada} entrada · ${total.salida} salida`,
    costo: `US$ ${costo.toFixed(3)}`,
    segundos: total.segundos.toFixed(1),
  });
}

main();
