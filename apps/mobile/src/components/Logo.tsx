import { StyleSheet, View } from 'react-native';
import { colores } from '../lib/tokens';

// El dibujo del logo de la web (components/Logo.tsx), en su grilla de 63 × 53: U pasa de esa grilla al alto.
const ALTO = 22;
const U = ALTO / 53;

type Props = {
  // Sobre la franja noche: barras blancas y la levantada en pelota. Sobre claro, todas en noche,
  // porque el lima no se ve sobre papel (design.md §6, decisión 173).
  sobreNoche?: boolean;
};

// El logo de la app: las marcas de una zona, tres partidos jugados y el último, levantado, es el set
// point (decisiones 104 y 105). Con View y no con SVG para no sumar una dependencia por un logo.
export function Logo({ sobreNoche = false }: Props) {
  const marca = sobreNoche ? colores.blanco : colores.noche;
  return (
    <View style={estilos.marco}>
      {[0, 17, 34].map((x) => (
        <View key={x} style={[estilos.marca, { left: x * U, backgroundColor: marca }]} />
      ))}
      <View style={[estilos.marca, estilos.enJuego, { backgroundColor: sobreNoche ? colores.pelota : colores.noche }]} />
    </View>
  );
}

const estilos = StyleSheet.create({
  marco: {
    width: 63 * U,
    height: ALTO,
  },
  marca: {
    position: 'absolute',
    top: 12 * U,
    width: 11 * U,
    height: 41 * U,
    borderRadius: 2 * U,
  },
  enJuego: {
    left: 52 * U,
    top: 0,
  },
});
