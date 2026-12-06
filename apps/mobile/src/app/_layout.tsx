// Un import por peso: el índice de cada paquete trae los 26 archivos (itálicas incluidas) y Metro
// los empaquetaría todos.
import { FunnelDisplay_600SemiBold } from '@expo-google-fonts/funnel-display/600SemiBold';
import { GeistMono_400Regular } from '@expo-google-fonts/geist-mono/400Regular';
import { GeistMono_500Medium } from '@expo-google-fonts/geist-mono/500Medium';
import { GeistMono_600SemiBold } from '@expo-google-fonts/geist-mono/600SemiBold';
import { InstrumentSans_400Regular } from '@expo-google-fonts/instrument-sans/400Regular';
import { InstrumentSans_500Medium } from '@expo-google-fonts/instrument-sans/500Medium';
import { InstrumentSans_600SemiBold } from '@expo-google-fonts/instrument-sans/600SemiBold';
import { InstrumentSans_700Bold } from '@expo-google-fonts/instrument-sans/700Bold';
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { SplashAnimado } from '../components/SplashAnimado';
import { SesionProvider, useSesion } from '../features/auth/SesionProvider';

// La splash del sistema se cambia enseguida por la animada (decisión 200), que queda hasta que están
// las fuentes y se leyó la sesión guardada: así ningún texto aparece con la fuente del sistema y no
// se ve el ingreso un instante antes de saber que había sesión.
// Las fuentes se cargan en tiempo de ejecución porque Expo Go no lee el plugin de expo-font.
SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

export default function RootLayout() {
  const [cargadas, error] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
    GeistMono_400Regular,
    GeistMono_500Medium,
    GeistMono_600SemiBold,
    FunnelDisplay_600SemiBold,
  });

  // React Native no tiene el foco de la ventana: sin esto, lo que está en pantalla queda viejo al
  // volver de WhatsApp, que es justo el flujo central (escribirle al rival y volver a la app).
  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (estado) => focusManager.setFocused(estado === 'active'));
    return () => suscripcion.remove();
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <SesionProvider>
        {/* Si una fuente no carga, la app sigue con la del sistema en vez de quedarse en la splash. */}
        <Navegacion fuentesListas={cargadas || error !== null} />
      </SesionProvider>
    </QueryClientProvider>
  );
}

// Sin sesión solo se llega al ingreso (decisión 042). Con sesión, al inicio si ya hay circuito, a
// elegirlo si juega en varios y todavía no eligió (decisión 040), y a sus inscripciones en curso si
// todavía no juega en ninguno (decisión 054). Cuando se confirma el pago, el circuito aparece y la
// app pasa sola al inicio.
function Navegacion({ fuentesListas }: { fuentesListas: boolean }) {
  const { cargando, sesion, perfiles, perfil } = useSesion();
  const listo = fuentesListas && !cargando;
  const sinCircuitos = sesion !== null && perfiles.length === 0;

  const [splash, setSplash] = useState(true);
  const sacarSplash = useCallback(() => setSplash(false), []);

  // La splash animada ya está en pantalla, igual a la del sistema: se la puede sacar sin que se note.
  useEffect(() => {
    void SplashScreen.hideAsync();
  }, []);

  // La splash va siempre en el mismo lugar: si cambiara de lugar al estar lista la app, se
  // reiniciaría a mitad de la vuelta.
  return (
    <>
      {listo && <Pantallas perfil={perfil !== null} sesion={sesion !== null} sinCircuitos={sinCircuitos} />}
      {splash && <SplashAnimado listo={listo} alTerminar={sacarSplash} />}
    </>
  );
}

function Pantallas({ perfil, sesion, sinCircuitos }: { perfil: boolean; sesion: boolean; sinCircuitos: boolean }) {
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected
          guard={perfil}
          redirectTo={!sesion ? '/ingresar' : sinCircuitos ? '/inscripciones' : '/circuitos'}
        >
          <Stack.Screen name="(pestanas)" />
          {/* Anotar la fecha de un partido (F14): pide lo mismo que las pestañas. */}
          <Stack.Screen name="partido/[id]/fecha" />
          {/* Cargar el resultado (decisión 127): queda esperando que el rival lo confirme. */}
          <Stack.Screen name="partido/[id]/resultado" />
          {/* La ficha de un jugador (F17), desde el ranking. */}
          <Stack.Screen name="ficha/[id]" />
          {/* Cómo te fue con el rival de un partido (F18). */}
          <Stack.Screen name="rival/[id]/index" />
          {/* Con quién comparar a un jugador, desde su ficha (decisión 143). */}
          <Stack.Screen name="comparar/[id]" />
          {/* Los cuadros del torneo, una ronda a la vez (F11, decisión 136), desde Mi zona. */}
          <Stack.Screen name="cuadros/[id]" />
          {/* Tus torneos y cada uno, desde la franja de Cuándo juego (decisión 182). */}
          <Stack.Screen name="torneos" />
          <Stack.Screen name="torneo/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={sesion && !sinCircuitos} redirectTo="/">
          <Stack.Screen name="circuitos" />
        </Stack.Protected>
        <Stack.Protected guard={sinCircuitos} redirectTo="/">
          <Stack.Screen name="inscripciones" />
        </Stack.Protected>
        <Stack.Protected guard={!sesion} redirectTo="/">
          <Stack.Screen name="ingresar" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
