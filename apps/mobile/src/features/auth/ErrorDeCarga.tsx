import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Boton } from '../../components/Boton';
import { ErrorApi } from '../../lib/api';
import { colores, fuentes } from '../../lib/tokens';
import { useSesion } from './SesionProvider';

// El error de una pantalla que pide login. Si el token venció, la sesión guardada no sirve: se
// ofrece volver a ingresar. Si el perfil guardado ya no está en el circuito, alcanza con volver a
// pedir los circuitos: la organización pudo haberlo borrado y vuelto a cargar con su email, y la
// cuenta lo vincula al pedirlos (decisión 174). Si el circuito ya no está, la app pasa a elegir otro.
export function ErrorDeCarga({ error, que, onReintentar }: { error: Error; que: string; onReintentar?: () => void }) {
  const { cerrarSesion, actualizarCircuitos } = useSesion();
  const [actualizando, setActualizando] = useState(false);
  const codigo = error instanceof ErrorApi ? error.codigo : null;

  if (codigo === 'NO_AUTENTICADO') {
    return (
      <View style={estilos.bloque}>
        <Text style={estilos.texto}>Tu sesión venció. Volvé a ingresar.</Text>
        <Boton texto="Volver a ingresar" variante="organizador" onPress={() => cerrarSesion()} />
      </View>
    );
  }

  if (codigo === 'SIN_PERFIL_DE_JUGADOR') {
    return (
      <View style={estilos.bloque}>
        <Text style={estilos.texto}>No te encontramos en el padrón de este circuito. Puede que la organización lo haya cambiado.</Text>
        <Boton
          texto={actualizando ? 'Actualizando…' : 'Actualizar mis circuitos'}
          disabled={actualizando}
          onPress={async () => {
            setActualizando(true);
            await actualizarCircuitos().finally(() => setActualizando(false));
          }}
        />
      </View>
    );
  }

  return (
    <View style={estilos.bloque}>
      <Text style={estilos.texto}>
        {codigo === 'SIN_CONEXION'
          ? 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.'
          : `No pudimos cargar ${que}. Probá de nuevo en unos minutos.`}
      </Text>
      {onReintentar && <Boton texto="Probar de nuevo" onPress={onReintentar} />}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloque: {
    gap: 14,
  },
  texto: {
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    lineHeight: 22,
    color: colores.pizarra700,
  },
});
