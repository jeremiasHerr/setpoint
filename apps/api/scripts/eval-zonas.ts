// Eval de la planilla de zonas: corre los PDF de tests/fixtures/NN-zonas-* contra la API real y compara
// con su .esperado.json. Cuesta unos centavos por corrida: no hace falta correrlo más de unas pocas veces.
// Cada zona termina "segura" (entra sola) o "para revisar". La métrica que importa es que ninguna zona
// que entra sola tenga un error: una zona que debía ir a revisión y entró sola, o con datos distintos
// de los esperados (los nombres, los puestos). Que una zona buena vaya a revisión de más es un costo
// menor: la persona la mira.
// El orden nombre/apellido de un nombre sin coma ("Quiroga Lautaro") es una conjetura del modelo: se
// cuenta aparte y no cuenta como un error de la zona.
// Uso: npm run eval:zonas -w apps/api
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { costoUsd, MODELO_IMPORTACION } from '../src/lib/ia';
import { grillaDeTrozos } from '../src/modules/padron/importacion/leer-grilla-zonas';
import { trozosDelPdf } from '../src/modules/padron/importacion/leer-pdf';
import { procesarZonas } from '../src/modules/padron/importacion/procesar-zonas';

const HOY = new Date('2026-11-29');
const CATEGORIAS = ['Segunda', 'Tercera'];

type ZonaEsperada = {
  letra: string;
  estado: 'segura' | 'para_revisar';
  puestos: number[];
  jugadores: { nombre: string; apellido: string }[];
  // Dónde está cada problema que se espera, como "fila:columna:total" ("-" si no aplica).
  motivos: string[];
};
type Esperado = {
  categoria: string;
  etapa: string;
  anio: number;
  edicion: string;
  mejoresTerceros: boolean;
  mejoresCuartos: boolean;
  zonas: ZonaEsperada[];
};

const palabras = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().split(/[\s,]+/).filter(Boolean).sort().join(' ');

async function main() {
  const carpeta = join(__dirname, '../tests/fixtures');
  const padron = JSON.parse(readFileSync(join(carpeta, 'padron.json'), 'utf-8'));
  const fixtures = readdirSync(carpeta).filter((f) => /-zonas-.*\.pdf$/.test(f)).sort();

  const total = { zonas: 0, solas: 0, revisar: 0, falsasSeguras: 0, seguraPeroDistinta: 0, deMas: 0, separacion: 0, jugadores: 0, entrada: 0, salida: 0, otros: 0, otrosTotal: 0 };

  for (const archivo of fixtures) {
    const esperado: Esperado = JSON.parse(readFileSync(join(carpeta, archivo.replace(/\.pdf$/, '.esperado.json')), 'utf-8'));
    const grilla = grillaDeTrozos(await trozosDelPdf(readFileSync(join(carpeta, archivo))));
    if (!grilla) throw new Error(`${archivo}: no se detectó como planilla de zonas`);

    const inicio = Date.now();
    const resultado = await procesarZonas(grilla, { archivo, etapas: padron.etapas, categorias: CATEGORIAS, hoy: HOY });
    const segundos = (Date.now() - inicio) / 1000;
    total.entrada += resultado.tokens.entrada;
    total.salida += resultado.tokens.salida;

    console.log(`\n── ${archivo}`);
    console.table({ intentos: resultado.intentos, tokens: `${resultado.tokens.entrada} entrada · ${resultado.tokens.salida} salida`, segundos: segundos.toFixed(1) });
    if (!resultado.ok) {
      console.log(`  ERROR: ${resultado.error}`);
      total.zonas += esperado.zonas.length;
      continue;
    }

    const { torneo } = resultado;
    const otros: [string, unknown, unknown][] = [
      ['categoria', esperado.categoria, torneo.categoria],
      ['etapa', esperado.etapa, torneo.etapa],
      ['anio', esperado.anio, torneo.anio],
      ['edicion', esperado.edicion, torneo.edicion],
      ['mejoresTerceros', esperado.mejoresTerceros, torneo.mejoresTerceros],
      ['mejoresCuartos', esperado.mejoresCuartos, torneo.mejoresCuartos],
      ['zonas', esperado.zonas.length, torneo.zonas.length],
    ];
    for (const [campo, e, o] of otros) {
      total.otrosTotal++;
      if (e === o) total.otros++;
      else console.log(`  ≠ ${campo}: esperaba ${e}, vino ${o}`);
    }

    for (const [k, e] of esperado.zonas.entries()) {
      const o = torneo.zonas[k];
      total.zonas++;
      if (!o) continue;
      if (o.estado === 'segura') total.solas++;
      else total.revisar++;

      const mismosPuestos = o.jugadores.every((j, i) => j.sistema.puesto === e.puestos[i]);
      const mismosNombres = o.jugadores.every((j, i) => palabras(`${j.nombre} ${j.apellido}`) === palabras(`${e.jugadores[i].nombre} ${e.jugadores[i].apellido}`));
      const separacion = o.jugadores.filter((j, i) => j.nombre === e.jugadores[i].nombre && j.apellido === e.jugadores[i].apellido).length;
      total.jugadores += o.jugadores.length;
      total.separacion += separacion;

      let veredicto = 'ok';
      if (o.estado === 'segura' && e.estado === 'para_revisar') {
        total.falsasSeguras++;
        veredicto = 'ERROR: entró sola y debía ir a revisión';
      } else if (o.estado === 'segura' && !(mismosPuestos && mismosNombres)) {
        total.seguraPeroDistinta++;
        veredicto = 'ERROR: entró sola con datos distintos de los esperados';
      } else if (o.estado === 'para_revisar' && e.estado === 'segura') {
        total.deMas++;
        veredicto = 'a revisión de más';
      } else if (o.estado === 'para_revisar') {
        const obtenidos = new Set(o.problemas.map((p) => `${p.fila ?? '-'}:${p.columna ?? '-'}:${p.total ?? '-'}`));
        const faltan = e.motivos.filter((m) => !obtenidos.has(m));
        if (faltan.length > 0) veredicto = `a revisión, pero no marcó ${faltan.join(', ')}`;
      }
      console.log(`  zona ${e.letra}: ${o.estado}${e.estado === o.estado ? '' : ` (esperaba ${e.estado})`} · ${veredicto} · nombres separados ${separacion}/${o.jugadores.length}`);
      if (o.estado === 'para_revisar' && veredicto !== 'ok') for (const p of o.problemas.slice(0, 4)) console.log(`      ⚠ ${p.detalle}${p.planilla ? ` [planilla ${p.planilla}` : ''}${p.sistema ? ` · sistema ${p.sistema}]` : p.planilla ? ']' : ''}`);
    }
    for (const g of torneo.problemas) console.log(`  ⚠ ${g}`);
  }

  const costo = costoUsd(total, MODELO_IMPORTACION);
  console.log('\n══ Total');
  console.table({
    zonas: total.zonas,
    'entran solas': total.solas,
    'a revisión': total.revisar,
    'errores en las que entran solas': total.falsasSeguras + total.seguraPeroDistinta,
    'a revisión de más': total.deMas,
    'título y banderas': `${total.otros} / ${total.otrosTotal}`,
    'nombres bien separados': `${total.separacion} / ${total.jugadores}`,
    tokens: `${total.entrada} entrada · ${total.salida} salida`,
    costo: `US$ ${costo.toFixed(3)}`,
  });
}

main();
