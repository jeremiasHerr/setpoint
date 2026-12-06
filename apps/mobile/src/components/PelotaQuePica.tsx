import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';
import { colores } from '../lib/tokens';

// La pelota que pica, como en la web (decisión 199): cae acelerando, se aplasta contra el piso, deja
// una onda y vuelve a subir girando. La app no tiene SVG, así que se dibuja con vistas: la pelota es
// un círculo que recorta dos aros más grandes, que son las costuras. Las medidas son las del dibujo
// de la web, de 120 × 120, por la escala.
const CICLO_MS = 950;
const GIRO_MS = 1330;
const MUESTRAS = 48;

type Props = {
  // Sobre noche (las franjas de arriba) la pelota va sola; sobre papel lleva un borde noche, porque el
  // lima sobre blanco casi no se ve.
  sobre?: 'claro' | 'noche';
  // El lado del dibujo, en puntos.
  tamano?: number;
};

// Cuánto está levantada la pelota en cada momento del pique, de 0 (en el piso) a 1 (arriba): baja
// acelerando hasta el 0,5 y sube frenándose.
function altura(t: number) {
  if (t < 0.5) return 1 - (t / 0.5) ** 2;
  if (t < 0.95) return 1 - (1 - (t - 0.5) / 0.45) ** 2;
  return 1;
}
// Qué tan cerca del piso está, para aplastarla y agrandar la sombra.
const cerca = (t: number) => Math.max(0, 1 - altura(t) / 0.12);

// Las curvas en muestras: Animated interpola en línea recta entre puntos, y con 48 alcanza para que
// la caída se vea acelerada.
const tiempos = Array.from({ length: MUESTRAS + 1 }, (_, i) => i / MUESTRAS);
const curva = (f: (t: number) => number) => tiempos.map(f);

export function PelotaQuePica({ sobre = 'claro', tamano = 56 }: Props) {
  const reloj = useRef(new Animated.Value(0)).current;
  const giro = useRef(new Animated.Value(0)).current;
  const [quieta, setQuieta] = useState(false);
  const k = tamano / 120;

  useEffect(() => {
    let activo = true;
    let pique: Animated.CompositeAnimation | undefined;
    void AccessibilityInfo.isReduceMotionEnabled().then((reducir) => {
      if (!activo) return;
      if (reducir) {
        setQuieta(true);
        return;
      }
      pique = Animated.parallel([
        Animated.loop(Animated.timing(reloj, { toValue: 1, duration: CICLO_MS, easing: Easing.linear, useNativeDriver: true })),
        Animated.loop(Animated.timing(giro, { toValue: 1, duration: GIRO_MS, easing: Easing.linear, useNativeDriver: true })),
      ]);
      pique.start();
    });
    return () => {
      activo = false;
      pique?.stop();
    };
  }, [reloj, giro]);

  const r = 18 * k;
  const piso = 102 * k;
  const salto = 56 * k;
  const sube = quieta ? 0 : reloj.interpolate({ inputRange: tiempos, outputRange: curva((t) => -salto * altura(t)) });
  const ancho = quieta ? 1 : reloj.interpolate({ inputRange: tiempos, outputRange: curva((t) => 1 + 0.28 * cerca(t)) });
  const alto = quieta ? 1 : reloj.interpolate({ inputRange: tiempos, outputRange: curva((t) => 1 - 0.28 * cerca(t)) });
  // Al aplastarse, la pelota baja la mitad de lo que se achica, para seguir apoyada en el piso.
  const apoyo = quieta ? 0 : reloj.interpolate({ inputRange: tiempos, outputRange: curva((t) => r * 0.28 * cerca(t)) });
  const sombra = quieta ? 1 : reloj.interpolate({ inputRange: tiempos, outputRange: curva((t) => 0.45 + 0.8 * (1 - altura(t))) });
  const sombraOpacidad = quieta ? 0.9 : reloj.interpolate({ inputRange: tiempos, outputRange: curva((t) => 0.22 + 0.73 * (1 - altura(t))) });
  const onda = reloj.interpolate({ inputRange: [0, 0.48, 0.5, 0.8, 1], outputRange: [0.55, 0.55, 0.95, 2.4, 2.4] });
  const ondaOpacidad = quieta ? 0 : reloj.interpolate({ inputRange: [0, 0.48, 0.5, 0.8, 1], outputRange: [0, 0, 0.72, 0, 0] });
  const vuelta = giro.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });

  const tinta = sobre === 'noche' ? colores.pelota : colores.noche;
  const costura = { position: 'absolute' as const, width: 2.2 * r, height: 3 * r, borderRadius: 1.5 * r, borderWidth: 2.3 * k, borderColor: colores.noche900, top: -0.5 * r };

  return (
    <View style={{ width: tamano, height: tamano }} pointerEvents="none">
      <View style={[estilos.centro, { top: piso - 1.1 * k, width: 68 * k, height: 2.2 * k, marginLeft: -34 * k, borderRadius: k, backgroundColor: sobre === 'noche' ? colores.bordeNoche : `${colores.noche}4D` }]} />
      <Animated.View
        style={[estilos.centro, { top: piso - 2.8 * k, width: 28 * k, height: 5.6 * k, marginLeft: -14 * k, borderRadius: 14 * k, borderWidth: 1.6 * k, borderColor: tinta, opacity: ondaOpacidad, transform: [{ scaleX: onda }, { scaleY: onda }] }]}
      />
      <Animated.View
        style={[estilos.centro, { top: piso - 3.2 * k, width: 34 * k, height: 6.4 * k, marginLeft: -17 * k, borderRadius: 17 * k, backgroundColor: sobre === 'noche' ? colores.noche900 : `${colores.noche}59`, opacity: sombraOpacidad, transform: [{ scaleX: sombra }] }]}
      />
      <Animated.View
        style={[
          estilos.centro,
          {
            top: piso - 2 * r,
            width: 2 * r,
            height: 2 * r,
            marginLeft: -r,
            borderRadius: r,
            overflow: 'hidden',
            backgroundColor: colores.pelota,
            borderWidth: sobre === 'claro' ? 1.6 * k : 0,
            borderColor: colores.noche,
            transform: [{ translateY: sube }, { translateY: apoyo }, { scaleX: ancho }, { scaleY: alto }],
          },
        ]}
      >
        <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ rotate: vuelta }] }]}>
          <View style={[costura, { left: -1.75 * r }]} />
          <View style={[costura, { right: -1.75 * r }]} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: { position: 'absolute', left: '50%' },
});
