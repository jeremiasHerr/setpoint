// Genera un fixture de la planilla de zonas sin ningún nombre real: lee el PDF de POLENTA, cambia cada
// nombre por uno ficticio y vuelve a escribir todo el texto en las mismas posiciones. Se mantiene todo
// lo demás: los resultados, los totales con sus errores, el título, las tablas de mejores terceros y
// cuartos, y los nombres en los dos órdenes, con las mayúsculas del original.
// Los PDF reales no están en el repo: se pasan por argumento.
// Uso: npx tsx scripts/anonimizar-zonas.ts <real.pdf> <salida.pdf>
// Además de la salida escribe <salida>.jugadores.json, con los nombres ficticios de cada zona: sirve para
// armar el .esperado.json y no se commitea.
import { readFileSync, writeFileSync } from 'node:fs';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { getDocumentProxy } from 'unpdf';
import { grillaDeTrozos, type Grilla } from '../src/modules/padron/importacion/leer-grilla-zonas';
import type { Trozo } from '../src/modules/padron/importacion/leer-pdf';

type TrozoConTamano = Trozo & { tamano: number };

const NOMBRES = [
  'Matías', 'Ignacio', 'Lautaro', 'Bruno', 'Facundo', 'Tomás', 'Emiliano', 'Gonzalo', 'Santiago', 'Ezequiel',
  'Maximiliano', 'Agustín', 'Joel', 'Ramiro', 'Valentín', 'Nahuel', 'Lisandro', 'Elías', 'Cristian', 'Alan',
  'Franco', 'Mauro', 'Rodrigo', 'Esteban', 'Hernán', 'Leandro', 'Damián', 'Ariel', 'Néstor', 'Oscar',
  'Patricio', 'Sebastián', 'Gerardo', 'Ulises', 'Marcos', 'Iván', 'Cecilio', 'Teodoro', 'Aldo', 'Benicio',
];
const APELLIDOS = [
  'Ibáñez', 'Peñalva', 'Quiroga', 'Montenegro', 'Villalba', 'Castaño', 'Echeverría', 'Lucero', 'Barrionuevo', 'Zabala',
  'Olmedo', 'Cabrera', 'Soria', 'Benítez', 'Arriaga', 'Palacios', 'Ríos Pereyra', 'Figueroa', 'Gallardo', 'Heredia',
  'Ledesma', 'Maidana', 'Navarrete', 'Orellana', 'Pacheco', 'Rinaldi', 'Roca Beltrán', 'Tapia', 'Urquiza', 'Vergara',
  'Yáñez', 'Zárate', 'Acosta', 'Bustos', 'Cardozo', 'Delgado', 'Escobar', 'Fontana', 'Godoy', 'Hidalgo',
  'Illesca', 'Jaramillo', 'Kessler', 'Lagos', 'Medina', 'Nievas', 'Ojeda', 'Paredes', 'Rojas Vera', 'Salinas',
  'Toledo', 'Uribe', 'Vallejos', 'Wagner', 'Ybarra', 'Zúñiga', 'Arce', 'Brizuela', 'Carranza', 'Dorrego',
  'Elizondo', 'Farías', 'Garay', 'Herrero', 'Iriarte', 'Juárez', 'Lamas', 'Miranda', 'Noriega', 'Ormaechea',
];

const FIJOS = new Set(['partidos ganados', 'dif set', 'dif game', 'puesto', 'zona', 'mejores terceros', 'mejores cuartos']);

// Lo que no es un nombre: números, marcadores, rótulos fijos, el título y la letra de la zona.
function esNombre(texto: string) {
  if (/^-?\d+$/.test(texto) || /\d+\/\d+/.test(texto) || /^[A-Za-z]$/.test(texto)) return false;
  return !FIJOS.has(texto.trim().toLowerCase()) && !/^TORNEO\b/i.test(texto);
}

const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

async function leerTrozos(ruta: string) {
  const pdf = await getDocumentProxy(new Uint8Array(readFileSync(ruta)));
  const trozos: TrozoConTamano[] = [];
  const pagina = await pdf.getPage(1);
  // unpdf no declara la vista de la página: se lee tal cual la entrega pdf.js.
  const [, , ancho, alto] = (pagina as unknown as { view: number[] }).view;
  const { items } = await pagina.getTextContent();
  for (const item of items) {
    if (!('str' in item) || item.str.trim() === '') continue;
    const [a, b, , , x, y] = item.transform;
    trozos.push({ texto: item.str.trim(), x0: x, x1: x + item.width, y, pagina: 1, tamano: Math.hypot(a, b) });
  }
  if (pdf.numPages > 1) throw new Error('El script lee solo PDF de una página');
  await pdf.loadingTask.destroy();
  return { trozos, ancho, alto };
}

// Los nombres ficticios: uno por cada nombre distinto, en el orden en que aparecen. No se usa ninguna
// palabra que esté en un nombre del original, para que no quede ni un nombre ni un apellido real.
function armarFicticios(originales: string[]) {
  const reales = new Set(originales.flatMap((o) => sinTildes(o).split(/[\s,]+/).filter(Boolean)));
  const libres = (lista: string[]) => lista.filter((p) => !sinTildes(p).split(/\s+/).some((w) => reales.has(w)));
  const nombres = libres(NOMBRES);
  const apellidos = libres(APELLIDOS);
  const unicos = [...new Set(originales)];
  if (unicos.length > Math.min(nombres.length, apellidos.length)) throw new Error('Faltan nombres ficticios');

  const mapa = new Map<string, { texto: string; nombre: string; apellido: string }>();
  unicos.forEach((original, k) => {
    const nombre = nombres[k];
    const apellido = apellidos[k];
    // Con coma, "Apellido, Nombre"; sin coma, los dos órdenes alternados: el original no dice cuál es.
    let texto = original.includes(',') ? `${apellido}, ${nombre}` : k % 2 === 0 ? `${apellido} ${nombre}` : `${nombre} ${apellido}`;
    if (original === original.toUpperCase()) texto = texto.toUpperCase();
    // "Nombre apellido": el segundo término en minúscula.
    else if (/^\S+ \p{Ll}/u.test(original)) texto = texto.replace(/ (\S+)$/, (_, ultimo: string) => ` ${ultimo.toLowerCase()}`);
    mapa.set(original, { texto, nombre, apellido });
  });
  return mapa;
}

async function main() {
  const [entrada, salida] = process.argv.slice(2);
  if (!entrada || !salida) throw new Error('Uso: npx tsx scripts/anonimizar-zonas.ts <real.pdf> <salida.pdf>');

  const { trozos, ancho, alto } = await leerTrozos(entrada);
  const ficticios = armarFicticios(trozos.filter((t) => esNombre(t.texto)).map((t) => t.texto));

  const doc = await PDFDocument.create();
  const fuente = await doc.embedFont(StandardFonts.Helvetica);
  const pagina = doc.addPage([ancho, alto]);
  for (const t of trozos) {
    const texto = esNombre(t.texto) ? ficticios.get(t.texto)!.texto : t.texto;
    // Un nombre ficticio más ancho que el original achica su letra para no tocar al de al lado: si no,
    // pdf.js junta los dos en un solo texto.
    const nombre = esNombre(t.texto);
    const original = t.x1 - t.x0;
    const tamano = nombre ? Math.min(t.tamano, (t.tamano * original) / fuente.widthOfTextAtSize(texto, t.tamano)) : t.tamano;
    const largo = fuente.widthOfTextAtSize(texto, tamano);
    // Los nombres de los renglones y de las tablas están alineados a la izquierda; todo lo demás está
    // centrado en su columna, y el centro es lo que ubica a cada celda.
    const x = t.x0 < 100 ? t.x0 : (t.x0 + t.x1) / 2 - largo / 2;
    pagina.drawText(texto, { x, y: t.y, size: tamano, font: fuente });
  }
  doc.setTitle('Planilla de zonas de prueba');
  doc.setProducer('setpoint');
  doc.setCreator('setpoint');
  writeFileSync(salida, await doc.save());

  // Se verifica que el lector saque de los ficticios la misma grilla que de los reales.
  const ficticio = await leerTrozos(salida);
  const real = grillaDeTrozos(trozos)!;
  const nuevo = grillaDeTrozos(ficticio.trozos)!;
  const cambiar = (g: Grilla): Grilla => ({
    ...g,
    zonas: g.zonas.map((z) => ({
      ...z,
      encabezado: z.encabezado.map((n) => ficticios.get(n)?.texto ?? n),
      filas: z.filas.map((f) => ({ ...f, nombre: ficticios.get(f.nombre)?.texto ?? f.nombre })),
    })),
  });
  if (JSON.stringify(cambiar(real)) !== JSON.stringify(nuevo)) {
    throw new Error('La grilla de los ficticios no es la de los reales');
  }

  const jugadores = nuevo.zonas.map((z) => ({
    letra: z.letra,
    jugadores: z.encabezado.map((enLaPlanilla) => {
      const f = [...ficticios.values()].find((x) => x.texto === enLaPlanilla)!;
      return { enLaPlanilla, nombre: f.nombre, apellido: f.apellido };
    }),
  }));
  writeFileSync(salida.replace(/\.pdf$/, '.jugadores.json'), `${JSON.stringify(jugadores, null, 2)}\n`);
  console.log(`${salida}: ${nuevo.zonas.length} zonas, ${ficticios.size} nombres cambiados, grilla verificada`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
