// Fechas cortas, con el mes (decisión 224): "sáb 14 nov", "sáb 14 nov · 10:00". A mano y no
// con Intl, para no depender de los datos de idioma que traiga el motor de JavaScript del celular.
const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

const dosCifras = (n: number) => String(n).padStart(2, '0');

export function diaCorto(iso: string) {
  const fecha = new Date(iso);
  return `${diaSinMes(iso)} ${MESES[fecha.getMonth()]}`;
}

// "sáb 14", para las celdas de la zona, donde el mes no entra.
export function diaSinMes(iso: string) {
  const fecha = new Date(iso);
  return `${DIAS[fecha.getDay()]} ${fecha.getDate()}`;
}

// Un día sin hora, como el cierre de la inscripción: se guarda a la medianoche UTC, que en Argentina
// es la noche anterior, así que se lee en UTC.
export function diaDelCalendario(iso: string) {
  const fecha = new Date(iso);
  return `${DIAS[fecha.getUTCDay()]} ${fecha.getUTCDate()} ${MESES[fecha.getUTCMonth()]}`;
}

// "18:42", en 24 horas.
export function hora(iso: string) {
  const fecha = new Date(iso);
  return `${dosCifras(fecha.getHours())}:${dosCifras(fecha.getMinutes())}`;
}

export function diaYHora(iso: string) {
  return `${diaCorto(iso)} · ${hora(iso)}`;
}

// Días que faltan para el último del plazo, contando hoy como 0. Ese día todavía se puede jugar. Como el
// cierre de la inscripción, el plazo es una medianoche UTC: leído en la hora de acá, vencía un día antes.
export function diasDelPlazo(iso: string, ahora = new Date()) {
  const ultimo = new Date(iso);
  const hoy = Date.UTC(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  return Math.round((Date.UTC(ultimo.getUTCFullYear(), ultimo.getUTCMonth(), ultimo.getUTCDate()) - hoy) / 86_400_000);
}

// Días enteros que faltan hasta la fecha, contando hoy como 0. Negativo si ya pasó.
export function diasHasta(iso: string, ahora = new Date()) {
  const inicio = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((inicio(new Date(iso)) - inicio(ahora)) / 86_400_000);
}
