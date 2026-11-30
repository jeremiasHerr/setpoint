// Arma en la base local una importación ya procesada con la planilla de zonas de un torneo en curso,
// para ver la revisión en la web sin llamar a la IA (la key local está vacía). En lugar del modelo usa
// el intérprete perfecto de los tests, y guarda la hoja como la guarda el servicio.
//
// Uso (desde apps/api):
//   npx tsx --env-file=.env scripts/probar-revision-zonas.ts [--fixture=10|11] [--con-ranking] [--org=polenta]
//     --fixture=11   (por defecto) Tercera, con mejores terceros; 10 es Segunda
//     --con-ranking  suma al lote una hoja de ranking, para ver el lote mixto
//     --org=polenta  la organización dueña de la importación
//
// Solo crea una importación PROCESADA con sus hojas: no borra ni toca nada más. Imprime el id y la URL
// de la web (hay que entrar con un administrador de la organización). Para limpiar, "Descartar" en la
// pantalla o borrar la fila de importaciones_padron.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { prisma } from '../src/lib/prisma';
import { auditarZonas } from '../src/modules/padron/importacion/auditar-zonas';
import { grillaDeTrozos } from '../src/modules/padron/importacion/leer-grilla-zonas';
import { trozosDelPdf } from '../src/modules/padron/importacion/leer-pdf';
import { armarTorneo } from '../src/modules/padron/importacion/procesar-zonas';
import { respuestaPerfecta } from '../tests/padron/interprete-zonas';

const arg = (nombre: string) => process.argv.find((a) => a.startsWith(`--${nombre}=`))?.split('=')[1];

async function main() {
  const fixture = arg('fixture') ?? '11';
  const slug = arg('org') ?? 'polenta';
  const conRanking = process.argv.includes('--con-ranking');

  const carpeta = join(__dirname, '../tests/fixtures');
  const pdf = readdirSync(carpeta).find((f) => f.startsWith(`${fixture}-zonas-`) && f.endsWith('.pdf'));
  if (!pdf) throw new Error(`No hay un fixture de zonas que empiece con ${fixture}`);
  const esperado = JSON.parse(readFileSync(join(carpeta, pdf.replace(/\.pdf$/, '.esperado.json')), 'utf-8'));

  const organizacion = await prisma.organizacion.findUnique({ where: { slug }, select: { id: true } });
  if (!organizacion) throw new Error(`No existe la organización ${slug}`);

  const grilla = grillaDeTrozos(await trozosDelPdf(readFileSync(join(carpeta, pdf))));
  if (!grilla) throw new Error(`${pdf}: no se detectó como planilla de zonas`);
  const respuesta = { ...respuestaPerfecta(grilla), edicion: esperado.edicion, categoria: esperado.categoria, etapa: esperado.etapa, anio: esperado.anio };
  const torneo = armarTorneo(grilla, respuesta, auditarZonas(grilla, respuesta));

  const ranking = {
    categoriaId: null,
    categoriaNueva: 'Segunda',
    etapas: ['Primavera'],
    propuesta: [{ fila: 4, nombre: 'Ana', apellido: 'Ruiz', casilleros: [{ etapa: 'Primavera', anio: 2025, puntos: 50 }], acumulado: null, coincideCon: null, confianza: null }],
    textos: { 4: 'Ruiz Ana' },
    auditoria: { globales: [], porFila: [] },
    conteos: { existentes: 0, nuevos: 1, dudosos: 0, conProblemas: 0 },
    revisar: {},
    aplicadas: [],
    error: null,
  };

  const { id } = await prisma.importacionPadron.create({
    data: { organizacionId: organizacion.id, archivoNombre: conRanking ? '2 archivos' : pdf, estado: 'PROCESADO' },
  });
  await prisma.hojaImportacion.createMany({
    data: [
      { importacionId: id, orden: 0, archivoNombre: pdf, hoja: '', estado: 'PROCESADO', resumen: { tipo: 'zonas', torneo, error: null, intentos: 1 } },
      ...(conRanking ? [{ importacionId: id, orden: 1, archivoNombre: 'Ranking.xlsx', hoja: 'Segunda', estado: 'PROCESADO' as const, resumen: ranking }] : []),
    ],
  });

  const web = process.env.WEB_URL ?? 'http://localhost:5173';
  console.log(`Importación ${id} (${pdf}${conRanking ? ' + ranking' : ''}) para ${slug}`);
  console.log(`Verla en: ${web}/padron/importar?id=${id}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
