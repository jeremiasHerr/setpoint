import { formasDelNombre, nombreCompleto } from '@setpoint/shared';
import { useState, type ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';

type Props = {
  jugador: { nombre: string; apellido: string };
  style?: StyleProp<TextStyle>;
  // Al lado de otra cosa en la misma fila: ocupa lo que sobra, que es lo que se mide.
  enFila?: boolean;
  // Lo que va pegado al nombre, como " · vos". Ocupa lugar, así que también se mide.
  sufijo?: ReactNode;
};

// El nombre de un jugador en un renglón: entero si entra, y si no "Tomas A. Mengon", "T. Mengon" o el
// apellido solo (decisión 218). React Native no dice cuánto mide un texto sin dibujarlo: cada forma se
// dibuja transparente, en un espacio donde entra seguro, y se muestra la primera que entra de verdad.
export function NombreJugador({ jugador, style, enFila = false, sufijo }: Props) {
  const [lugar, setLugar] = useState(0);
  const [anchos, setAnchos] = useState<Record<number, number>>({});

  const formas = formasDelNombre(jugador.nombre).map((nombre) => nombreCompleto({ nombre, apellido: jugador.apellido }));
  const medidas = lugar > 0 && formas.every((_, i) => anchos[i] !== undefined);
  const entra = formas.findIndex((_, i) => anchos[i] <= lugar);
  const elegida = !medidas ? 0 : entra === -1 ? formas.length - 1 : entra;

  return (
    <View style={enFila && estilos.enFila} onLayout={(e) => setLugar(e.nativeEvent.layout.width)}>
      {/* Con un lector de pantalla se lee siempre entero. */}
      <Text style={style} numberOfLines={1} accessibilityLabel={sufijo ? undefined : formas[0]}>
        {formas[elegida]}
        {sufijo}
      </Text>
      <View style={estilos.medidor} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {formas.map((forma, i) => (
          <Text
            key={i}
            style={style}
            numberOfLines={1}
            onLayout={(e) => {
              const { width } = e.nativeEvent.layout;
              setAnchos((previos) => (previos[i] === width ? previos : { ...previos, [i]: width }));
            }}
          >
            {forma}
            {sufijo}
          </Text>
        ))}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  enFila: { flex: 1 },
  medidor: { position: 'absolute', top: 0, left: 0, width: 2000, alignItems: 'flex-start', opacity: 0 },
});
