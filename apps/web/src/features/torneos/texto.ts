const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// El campo vacío queda en 0 mientras se escribe; el schema lo rechaza al guardar.
export function aEntero(texto: string, maximo: number) {
  return Math.min(maximo, Number(texto.replace(/\D/g, '')) || 0);
}

// 'AAAA-MM-DD' de hoy, en la hora de quien mira.
export const hoy = () => new Intl.DateTimeFormat('en-CA').format(new Date());

// '2026-10-06' -> '6 oct'. Se arma desde el texto para que no se corra por zona horaria.
export function diaCorto(dia: string) {
  const [, mes, numero] = dia.split('-').map(Number);
  return `${numero} ${MESES[mes - 1]}`;
}

const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// '2026-10-23' -> 'viernes 23'. En UTC, para que el día de la semana no se corra por zona horaria.
export function diaConSemana(dia: string) {
  const [anio, mes, numero] = dia.split('-').map(Number);
  return `${DIAS[new Date(Date.UTC(anio, mes - 1, numero)).getUTCDay()]} ${numero}`;
}

// '2026-11-13' -> 'vie 13': la fecha corta de design.md §8.
export function diaConSemanaCorto(dia: string) {
  return diaConSemana(dia).replace(/^\S+/, (nombre) => nombre.slice(0, 3));
}

export function rangoDeDias(desde: string, hasta: string) {
  return `${diaCorto(desde)} al ${diaCorto(hasta)}`;
}

const formatoDiaCorto = new Intl.DateTimeFormat('es-AR', { weekday: 'short', day: 'numeric', timeZone: 'America/Argentina/Buenos_Aires' });

// "sáb 14", para la fecha que anotaron los jugadores, que tiene hora.
export function elDiaCorto(fechaHora: string) {
  return formatoDiaCorto.format(new Date(fechaHora)).replace('.', '').replace(',', '');
}

const hora = new Intl.DateTimeFormat('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'America/Argentina/Buenos_Aires' });

// "sáb 14 · 10:00", como en la app.
export function elDiaYHora(fechaHora: string) {
  return `${elDiaCorto(fechaHora)} · ${hora.format(new Date(fechaHora))}`;
}

const claveDeDia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });

// Lo que dice un partido sin resultado cuando ya pasó el día que acordaron: "mar 1 · falta el
// resultado". null si es hoy o más adelante. Se mira el día y no la hora, como en el Calendario:
// el que arrancó hace una hora se está jugando. En el tablero, en cambio, cuenta la hora, porque
// ahí la organización ya lo puede cargar (decisión 151).
export function faltaElResultado(fechaHora: string) {
  if (claveDeDia.format(new Date(fechaHora)) >= claveDeDia.format(new Date())) return null;
  return `${elDiaCorto(fechaHora)} · falta el resultado`;
}

// '2026-12-21' -> '21/12', para las fechas de un cronograma en una línea.
export function diaYMes(dia: string) {
  const [, mes, numero] = dia.split('-').map(Number);
  return `${numero}/${mes}`;
}

// "19:00": solo la hora de una fecha acordada, en Argentina.
export function laHora(fechaHora: string) {
  return hora.format(new Date(fechaHora));
}
