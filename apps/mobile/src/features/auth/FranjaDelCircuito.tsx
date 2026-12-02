import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colores, medidas } from '../../lib/tokens';
import { EncabezadoCircuito } from './EncabezadoCircuito';

type Props = {
  // Lo que va a la derecha del nombre del circuito.
  derecha?: ReactNode;
  // Lo que va debajo, adentro de la franja.
  children?: ReactNode;
};

// La franja noche de arriba de las pestañas (decisión 181), con las esquinas de abajo redondeadas:
// la misma pieza que marca de qué circuito es cada pantalla en la web (decisión 158). Va adentro
// del scroll, a todo el ancho, y llega hasta arriba de la barra del sistema.
export function FranjaDelCircuito({ derecha, children }: Props) {
  const { top } = useSafeAreaInsets();

  // Sobre noche, los íconos de la barra del sistema van claros; al salir, vuelven a oscuros.
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );

  return (
    <View style={[estilos.franja, { paddingTop: top + 14 }]}>
      <View style={estilos.fila}>
        <EncabezadoCircuito />
        {derecha}
      </View>
      {children}
    </View>
  );
}

const estilos = StyleSheet.create({
  franja: {
    marginHorizontal: -medidas.margen,
    paddingHorizontal: medidas.margen + 4,
    paddingBottom: 20,
    gap: 18,
    backgroundColor: colores.noche,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  fila: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
});
