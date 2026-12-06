import { RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PelotaQuePica } from './PelotaQuePica';

// Tirar para actualizar con la pelota en lugar del círculo de Android (decisión 199). El círculo lo
// dibuja el sistema y no se le puede cambiar el dibujo: se lo deja transparente y fuera de la
// pantalla, y mientras actualiza pica la pelota arriba, sobre la franja.
export function tirarParaActualizar(actualizando: boolean, alActualizar: () => void) {
  return (
    <RefreshControl
      refreshing={actualizando}
      onRefresh={alActualizar}
      colors={['transparent']}
      progressBackgroundColor="transparent"
      tintColor="transparent"
      progressViewOffset={-200}
    />
  );
}

// Va como último hijo de la pantalla, encima del ScrollView.
export function PelotaActualizando({ visible, sobre = 'noche' }: { visible: boolean; sobre?: 'claro' | 'noche' }) {
  const { top } = useSafeAreaInsets();
  if (!visible) return null;
  return (
    <View style={[estilos.arriba, { top: top + 4 }]} pointerEvents="none" accessible accessibilityLabel="Actualizando" accessibilityLiveRegion="polite">
      <PelotaQuePica sobre={sobre} />
    </View>
  );
}

const estilos = StyleSheet.create({
  arriba: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
