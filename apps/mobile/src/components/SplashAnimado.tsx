import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import { colores } from '../lib/tokens';

// El splash con el logo animado, como el logo de la web con el mouse encima (decisión 200): el set
// point recorre las marcas, las tres primeras se levantan y toman el lima en su turno y la última
// llega en el suyo. El splash del sistema es una imagen fija; esta pantalla lo tapa igual, en noche
// y con el logo del mismo tamaño, y pica hasta que la app está lista: entonces termina la vuelta y
// se desvanece.

// El logo del splash nativo mide 200 dp de ancho de imagen, y en esa imagen de 1024 px cada unidad
// de la grilla de 63 × 53 son 7 px.
const U = (200 / 1024) * 7;
const VUELTA_MS = 1200;
const SALIDA_MS = 250;

type Props = {
  listo: boolean;
  alTerminar: () => void;
};

// Los tiempos de la web (index.css, logo-pasa y logo-llega), en fracciones de una vuelta de 1,2 s:
// cada una de las tres primeras sube 400 ms con 200 de diferencia y llega arriba a los 160; la
// última espera abajo y llega entre los 600 y los 760. Después, 400 ms quieto.
const ms = (n: number) => n / VUELTA_MS;
const pasa = (inicio: number) => [0, ms(inicio), ms(inicio + 160), ms(inicio + 400), 1];

export function SplashAnimado({ listo, alTerminar }: Props) {
  const reloj = useRef(new Animated.Value(0)).current;
  const opacidad = useRef(new Animated.Value(1)).current;
  const listoRef = useRef(listo);
  listoRef.current = listo;

  useEffect(() => {
    let activo = true;
    const salir = () =>
      Animated.timing(opacidad, { toValue: 0, duration: SALIDA_MS, useNativeDriver: true }).start(() => activo && alTerminar());
    const vuelta = () => {
      reloj.setValue(0);
      Animated.timing(reloj, { toValue: 1, duration: VUELTA_MS, easing: Easing.linear, useNativeDriver: true }).start(({ finished }) => {
        if (!activo || !finished) return;
        if (listoRef.current) salir();
        else vuelta();
      });
    };
    // Con "reducir movimiento" el logo queda quieto y el splash espera a que la app esté lista.
    let espera: ReturnType<typeof setInterval> | undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then((reducir) => {
      if (!activo) return;
      if (!reducir) return vuelta();
      reloj.setValue(1);
      espera = setInterval(() => {
        if (listoRef.current) {
          clearInterval(espera);
          salir();
        }
      }, 100);
    });
    return () => {
      activo = false;
      clearInterval(espera);
    };
  }, [reloj, opacidad, alTerminar]);

  return (
    <Animated.View style={[StyleSheet.absoluteFill, estilos.fondo, { opacity: opacidad }]} pointerEvents="none" accessibilityLabel="Abriendo Setpoint">
      <StatusBar style="light" />
      <View style={estilos.logo}>
        {[0, 1, 2].map((i) => {
          const tramo = pasa(i * 200);
          const sube = reloj.interpolate({ inputRange: tramo, outputRange: [0, 0, -12 * U, 0, 0] });
          const lima = reloj.interpolate({ inputRange: tramo, outputRange: [0, 0, 1, 0, 0] });
          return (
            <Animated.View key={i} style={[estilos.marca, { left: i * 17 * U, transform: [{ translateY: sube }] }]}>
              <Animated.View style={[StyleSheet.absoluteFill, estilos.lima, { opacity: lima }]} />
            </Animated.View>
          );
        })}
        <Animated.View
          style={[
            estilos.marca,
            estilos.lima,
            {
              left: 52 * U,
              top: 0,
              transform: [{ translateY: reloj.interpolate({ inputRange: [0, ms(600), ms(760), 1], outputRange: [12 * U, 12 * U, 0, 0] }) }],
            },
          ]}
        >
          <Animated.View
            style={[StyleSheet.absoluteFill, estilos.blanca, { opacity: reloj.interpolate({ inputRange: [0, ms(600), ms(760), 1], outputRange: [1, 1, 0, 0] }) }]}
          />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  fondo: { backgroundColor: colores.noche900, alignItems: 'center', justifyContent: 'center' },
  logo: { width: 63 * U, height: 53 * U },
  marca: { position: 'absolute', top: 12 * U, width: 11 * U, height: 41 * U, borderRadius: 2 * U, backgroundColor: colores.blanco, overflow: 'hidden' },
  lima: { backgroundColor: colores.pelota },
  blanca: { backgroundColor: colores.blanco },
});
