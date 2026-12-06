import { VUELTA_DEL_PAGO_EN_LA_APP } from '@setpoint/shared';
import * as WebBrowser from 'expo-web-browser';
import { Linking } from 'react-native';

// El checkout de MercadoPago, en una pestaña del navegador encima de la app (decisión 198). Termina
// cuando MercadoPago vuelve a la página que abre la app, que cierra la pestaña, o cuando el jugador
// la cierra. En los dos casos la app pregunta a la API cómo quedó: el pago lo confirma el webhook,
// nunca la vuelta.
export async function abrirElCheckout(url: string) {
  try {
    await WebBrowser.openAuthSessionAsync(url, VUELTA_DEL_PAGO_EN_LA_APP);
  } catch {
    // Sin un navegador que abra pestañas, el del sistema: el jugador vuelve solo y la app se
    // actualiza al volver al frente.
    await Linking.openURL(url);
  }
}
