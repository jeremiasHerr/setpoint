import type { BottomTabBarProps } from 'expo-router/tabs';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colores, fuentes, radios } from '../lib/tokens';

const ALTO = 68;
const SEPARACION = 14;

// Cuánto tiene que dejar abajo cada pestaña para que lo último no quede tapado por la barra.
export function useEspacioBarra() {
  const { bottom } = useSafeAreaInsets();
  return ALTO + SEPARACION + bottom + 20;
}

type Icono = 'calendario' | 'zona' | 'ranking';

const ICONOS: Record<string, Icono> = { index: 'calendario', zona: 'zona', ranking: 'ranking' };

// Barra de pestañas de la app (decisión 181, que reemplaza a la 045): flotante, redondeada, con
// ícono y texto. La pestaña activa va en una píldora noche con el ícono en lima.
export function BarraDePestanas({ state, descriptors, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View pointerEvents="box-none" style={[estilos.capa, { bottom: insets.bottom + SEPARACION }]}>
      <View style={estilos.barra} accessibilityRole="tablist">
        {state.routes.map((ruta, i) => {
          const activa = state.index === i;
          const titulo = descriptors[ruta.key].options.title ?? ruta.name;
          const color = activa ? colores.lona : colores.pizarra500;

          return (
            <Pressable
              key={ruta.key}
              accessibilityRole="tab"
              accessibilityLabel={titulo}
              accessibilityState={{ selected: activa }}
              onPress={() => !activa && navigateToTab(ruta.key)}
              style={({ pressed }) => [estilos.pestana, activa && estilos.activa, pressed && !activa && estilos.apretada]}
            >
              <Dibujo icono={ICONOS[ruta.name] ?? 'calendario'} color={color} />
              <Text style={[estilos.texto, activa && estilos.textoActivo]} numberOfLines={1}>
                {titulo}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

// Los íconos se dibujan con View: para tres íconos no se suma react-native-svg, como el logo.
function Dibujo({ icono, color }: { icono: Icono; color: string }) {
  if (icono === 'calendario') {
    return (
      <View style={estilos.icono}>
        <View style={[estilos.calendario, { borderColor: color }]}>
          <View style={[estilos.calendarioLinea, { backgroundColor: color }]} />
        </View>
      </View>
    );
  }
  if (icono === 'zona') {
    return (
      <View style={[estilos.icono, estilos.zona]}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={[estilos.zonaCelda, { borderColor: color }]} />
        ))}
      </View>
    );
  }
  return (
    <View style={[estilos.icono, estilos.ranking]}>
      {[9, 17, 12].map((alto, i) => (
        <View key={i} style={[estilos.rankingBarra, { height: alto, backgroundColor: color }]} />
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  capa: {
    position: 'absolute',
    left: 16,
    right: 16,
  },
  barra: {
    height: ALTO,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 4,
    backgroundColor: colores.papel,
    borderRadius: radios.chip,
    borderWidth: 1,
    borderColor: colores.lineaSuave,
    shadowColor: colores.noche900,
    shadowOpacity: 0.22,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 12,
  },
  pestana: {
    flex: 1,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    borderRadius: radios.chip,
  },
  activa: {
    backgroundColor: colores.noche,
  },
  apretada: {
    backgroundColor: colores.niebla,
  },
  texto: {
    fontFamily: fuentes.sans[500],
    fontSize: 13,
    color: colores.pizarra500,
  },
  textoActivo: {
    fontFamily: fuentes.sans[600],
    color: colores.blanco,
  },
  icono: {
    width: 20,
    height: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendario: {
    width: 18,
    height: 16,
    borderWidth: 2,
    borderRadius: 3,
    borderTopWidth: 5,
  },
  calendarioLinea: {
    position: 'absolute',
    left: 3,
    right: 3,
    top: 3,
    height: 2,
    borderRadius: 1,
  },
  zona: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
    width: 17,
  },
  zonaCelda: {
    width: 7,
    height: 7,
    borderWidth: 2,
    borderRadius: 2,
  },
  ranking: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  rankingBarra: {
    width: 4,
    borderRadius: 1.5,
  },
});
