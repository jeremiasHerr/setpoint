import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { estilosDeFranja } from '../features/auth/FranjaDelCircuito';
import { useBarraDelSistemaClara } from '../lib/barraDelSistema';
import { colores, fuentes, radios } from '../lib/tokens';

type Props = {
  titulo: string;
  bajada?: string;
  // Lo que va a la derecha de la flecha, como un estado.
  derecha?: ReactNode;
  children?: ReactNode;
};

// La franja noche de las pantallas que se abren desde una pestaña (decisión 182): la flecha para
// volver, el título y lo que haga falta debajo. Es la misma franja que la del circuito.
export function FranjaDeVuelta({ titulo, bajada, derecha, children }: Props) {
  const { top } = useSafeAreaInsets();
  useBarraDelSistemaClara();

  return (
    <View style={[estilosDeFranja.franja, { paddingTop: top + 14 }]}>
      <View style={estilos.fila}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Volver"
          onPress={() => router.back()}
          style={({ pressed }) => [estilos.volver, pressed && estilos.apretado]}
        >
          <View style={estilos.flecha} />
        </Pressable>
        {derecha}
      </View>
      <View style={estilos.textos}>
        <Text style={estilos.titulo} accessibilityRole="header">
          {titulo}
        </Text>
        {bajada && <Text style={estilos.bajada}>{bajada}</Text>}
      </View>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  volver: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radios.tarjeta,
    borderWidth: 1,
    borderColor: colores.bordeNoche,
    backgroundColor: colores.noche2,
  },
  apretado: {
    opacity: 0.6,
  },
  // Un ángulo hecho con dos bordes, como el chevron del encabezado.
  flecha: {
    width: 11,
    height: 11,
    marginLeft: 4,
    borderLeftWidth: 2.5,
    borderBottomWidth: 2.5,
    borderColor: colores.blanco,
    transform: [{ rotate: '45deg' }],
  },
  textos: {
    gap: 4,
  },
  titulo: {
    fontFamily: fuentes.display[600],
    fontSize: 28,
    lineHeight: 32,
    letterSpacing: -0.56,
    color: colores.blanco,
  },
  bajada: {
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    color: colores.pizarra400,
  },
});
