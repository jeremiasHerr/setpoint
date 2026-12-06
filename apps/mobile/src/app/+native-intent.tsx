import { VUELTA_DEL_PAGO_EN_LA_APP } from '@setpoint/shared';

// Los links que abren la app. La vuelta del checkout de MercadoPago (decisión 198) la espera
// expo-web-browser para cerrar la pestaña del pago, y el router no tiene adónde ir con ella. Si la app
// estaba cerrada y la abre ese link, arranca en el inicio, donde Tus torneos muestra la inscripción.
export function redirectSystemPath({ path, initial }: { path: string; initial: boolean }) {
  if (path.startsWith(VUELTA_DEL_PAGO_EN_LA_APP) || path.includes('vuelta-del-pago')) return initial ? '/' : null;
  return path;
}
