import type { Prisma } from '@prisma/client';

const SLUG_POR_DEFECTO = 'mi-circuito';

// La página de un circuito es setpoint.com.ar/<slug> (decisión 226): no puede llamarse como una pantalla
// de la web, que ganaría la dirección. Un test controla que estén todas las rutas de App.tsx.
export const SLUGS_RESERVADOS = [
  // Las pantallas de la web y lo que sirve el servidor.
  'api', 'assets', 'c', 'catalogo', 'circuito', 'i', 'ingresar', 'inicio', 'inscripcion', 'padron', 'pinturas',
  'recuperar-contrasena', 'registro', 'restablecer-contrasena', 'torneos',
  // Las que más probablemente se sumen: liberar un nombre después es fácil, y sacárselo a un circuito no.
  'admin', 'app', 'ayuda', 'blog', 'circuitos', 'contacto', 'cuenta', 'jugador', 'jugadores', 'legales', 'precios',
  'privacidad', 'ranking', 'setpoint', 'terminos', 'www',
];

// Mismo algoritmo que la vista previa del formulario de registro,
// para que el slug que ve la organización sea el que se guarda.
export function aSlug(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

// Si el slug ya está tomado o es una pantalla de la web, prueba base-2, base-3, ... hasta encontrar uno libre.
export async function slugDisponible(tx: Prisma.TransactionClient, nombre: string) {
  const base = aSlug(nombre) || SLUG_POR_DEFECTO;
  const tomados = await tx.organizacion.findMany({
    where: { slug: { startsWith: base } },
    select: { slug: true },
  });
  const usados = new Set([...SLUGS_RESERVADOS, ...tomados.map((o) => o.slug)]);

  if (!usados.has(base)) return base;
  let n = 2;
  while (usados.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}
