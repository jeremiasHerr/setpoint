// Lo que comparten las pantallas del organizador en el encabezado.
import { esTitular, type Sesion } from '../auth/sesion';

const INICIO = { etiqueta: 'Inicio', href: '/inicio' };

// Un colaborador entra a los torneos desde el inicio, y no tiene Circuito ni Jugadores (decisión 227).
export function navegacionDe(sesion: Sesion) {
  return esTitular(sesion) ? [INICIO, { etiqueta: 'Circuito', href: '/circuito' }, { etiqueta: 'Jugadores', href: '/padron' }] : [INICIO];
}

export function iniciales(nombre: string) {
  return nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((palabra) => palabra[0]?.toUpperCase() ?? '')
    .join('');
}

// La del primer nombre y la del apellido: "Juan Pablo" "Pérez" es JP. Sin apellido, del nombre solo:
// las cuentas de antes de la decisión 211 lo tienen vacío, con el nombre completo en un campo, y las
// sesiones guardadas desde antes ni lo traen.
export function inicialesDeLaCuenta({ nombre, apellido }: { nombre: string; apellido?: string }) {
  if (!apellido?.trim()) return iniciales(nombre);
  return iniciales(nombre).slice(0, 1) + iniciales(apellido).slice(0, 1);
}
