import { RefreshControl } from 'react-native';

// Tirar para actualizar, con el círculo de Android (decisión 202).
export function tirarParaActualizar(actualizando: boolean, alActualizar: () => void) {
  return <RefreshControl refreshing={actualizando} onRefresh={alActualizar} />;
}
