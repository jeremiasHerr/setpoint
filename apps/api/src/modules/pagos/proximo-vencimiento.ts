// Cuándo corre la próxima vuelta del vencimiento de reservas (decisión 163). Corre cuando vence la
// reserva más próxima, y sin reservas pendientes no consulta la base: Neon la apaga a los 5 minutos
// sin consultas, y una vuelta cada minuto la dejaba prendida todo el mes.
//
// Cada lugar que guarda una reserva con vencimiento avisa acá. Si avisa desde una transacción que
// después falla, cuesta una vuelta de más que no encuentra nada. El módulo no importa nada, para
// que lo usen la inscripción, el pago y la lista de espera sin un ciclo con vencimiento.ts.

// Un segundo después del vencimiento, para que al consultar la reserva ya esté vencida.
const MARGEN_MS = 1000;
// El máximo de setTimeout: con más, Node lo dispara enseguida. Si se llega, la vuelta no encuentra
// nada vencido y vuelve a programar.
const MAXIMO_MS = 2 ** 31 - 1;

let vuelta: (() => unknown) | null = null;
let temporizador: ReturnType<typeof setTimeout> | undefined;
let proxima: number | null = null;

// La registra la API al arrancar. Sin ella (los tests, el seed), los avisos no programan nada.
export function alVencerUnaReserva(revisar: () => unknown) {
  vuelta = revisar;
}

export function venceUnaReserva(vence: Date) {
  if (!vuelta) return;
  const cuando = vence.getTime();
  // Ya hay una vuelta antes: esa la va a encontrar y programar la siguiente.
  if (proxima !== null && proxima <= cuando) return;

  clearTimeout(temporizador);
  proxima = cuando;
  const espera = Math.min(Math.max(cuando - Date.now(), 0) + MARGEN_MS, MAXIMO_MS);
  temporizador = setTimeout(() => {
    proxima = null;
    vuelta?.();
  }, espera);
  // Como las otras tareas: el temporizador no mantiene viva a la API.
  temporizador.unref();
}
