import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback } from 'react';

// Sobre una franja noche, los íconos de la barra del sistema van claros; al salir de la pantalla,
// vuelven a oscuros, que es lo que pone el layout para el resto (decisión 181).
export function useBarraDelSistemaClara() {
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle('light');
      return () => setStatusBarStyle('dark');
    }, []),
  );
}
