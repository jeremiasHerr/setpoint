import type { PartidoDelJugador } from '@setpoint/shared';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NombreJugador } from '../../components/NombreJugador';
import { diaYHora } from '../../lib/fechas';
import { colores, fuentes, tabular } from '../../lib/tokens';

// El resto del torneo: los que tienen fecha más adelante y los jugados. El punto verde marca los
// que ganó. Cada fila abre la ficha del rival, la misma que abre el ranking.
export function OtrosPartidos({ partidos }: { partidos: PartidoDelJugador[] }) {
  return (
    <View style={estilos.lista}>
      {partidos.map((p, i) => (
        <Pressable
          key={p.id}
          accessibilityRole="button"
          accessibilityLabel={`Ver la ficha de ${p.rival!.nombre} ${p.rival!.apellido}`}
          onPress={() => router.push({ pathname: '/ficha/[id]', params: { id: String(p.rival!.jugadorId) } })}
          style={({ pressed }) => [estilos.fila, i < partidos.length - 1 && estilos.conLinea, pressed && estilos.apretada]}
        >
          <View style={estilos.nombre}>
            {p.resultado?.gano && <View style={estilos.punto} />}
            <NombreJugador jugador={p.rival!} style={estilos.rival} enFila />
          </View>
          <View style={estilos.derecha}>
            <Text style={[estilos.dato, p.resultado && estilos.marcador]}>
              {p.resultado ? p.resultado.marcador : p.fechaAcordada ? diaYHora(p.fechaAcordada) : ''}
            </Text>
            <View style={estilos.flecha} />
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  lista: {
    borderWidth: 1,
    backgroundColor: colores.papel,
    borderColor: colores.linea,
    borderRadius: 16,
    overflow: 'hidden',
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 17,
    paddingHorizontal: 18,
  },
  apretada: {
    backgroundColor: colores.lineaSuave,
  },
  conLinea: {
    borderBottomWidth: 1,
    borderBottomColor: colores.linea,
  },
  nombre: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  punto: {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: colores.lonaTexto,
  },
  rival: {
    flexShrink: 1,
    fontFamily: fuentes.sans[500],
    fontSize: 18,
    color: colores.noche,
  },
  derecha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  // Un ángulo hecho con dos bordes, como en el encabezado del circuito: sin react-native-svg.
  flecha: {
    width: 8,
    height: 8,
    marginRight: 2,
    borderRightWidth: 1.8,
    borderBottomWidth: 1.8,
    borderColor: colores.pizarra450,
    transform: [{ rotate: '-45deg' }],
  },
  dato: {
    fontFamily: fuentes.mono[400],
    fontSize: 14,
    color: colores.pizarra500,
    ...tabular,
  },
  marcador: {
    fontFamily: fuentes.mono[500],
    color: colores.noche,
  },
});
