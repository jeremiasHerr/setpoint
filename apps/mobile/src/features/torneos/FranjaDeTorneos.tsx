import type { TorneoDelJugador } from '@setpoint/shared';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colores, fuentes, medidas, radios, tabular } from '../../lib/tokens';
import { detalleDelTorneo, marcaDelMomento, rotuloDelMomento } from './textos';
import { useMisTorneos } from './useMisTorneos';

// Tus torneos, adentro de la franja noche de Cuándo juego (decisión 182): una tarjeta por torneo,
// que se desliza de costado. Así se ve el torneo que la organización acaba de publicar, y los
// sueltos, aunque se esté jugando otro.
export function FranjaDeTorneos() {
  const consulta = useMisTorneos();
  const torneos = consulta.data?.torneos ?? [];
  if (torneos.length === 0) return null;

  return (
    <View style={estilos.bloque}>
      <View style={estilos.encabezado}>
        <Text style={estilos.titulo}>
          Tus torneos · <Text style={estilos.cantidad}>{torneos.length}</Text>
        </Text>
        <Pressable accessibilityRole="link" hitSlop={12} onPress={() => router.push('/torneos')}>
          <Text style={estilos.verTodos}>Ver todos</Text>
        </Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={estilos.carril} contentContainerStyle={estilos.tarjetas}>
        {torneos.map((torneo) => (
          <TarjetaDeTorneo key={torneo.id} torneo={torneo} />
        ))}
      </ScrollView>
    </View>
  );
}

function TarjetaDeTorneo({ torneo }: { torneo: TorneoDelJugador }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${torneo.nombre}, ${torneo.categoria}. ${rotuloDelMomento(torneo)}. ${detalleDelTorneo(torneo)}`}
      onPress={() => router.push({ pathname: '/torneo/[id]', params: { id: String(torneo.id) } })}
      style={({ pressed }) => [estilos.tarjeta, pressed && estilos.apretada]}
    >
      <View style={estilos.momento}>
        <View style={[estilos.punto, { backgroundColor: marcaDelMomento(torneo) }]} />
        <Text style={estilos.textoMomento} numberOfLines={1}>
          {rotuloDelMomento(torneo)}
        </Text>
        {torneo.nuevo && (
          <View style={estilos.nuevo}>
            <Text style={estilos.textoNuevo}>nuevo</Text>
          </View>
        )}
      </View>
      <Text style={estilos.nombre} numberOfLines={1}>
        {torneo.nombre}
      </Text>
      <Text style={estilos.detalle} numberOfLines={1}>
        {torneo.suelto ? 'Suelto' : torneo.categoria} · {detalleDelTorneo(torneo)}
      </Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  bloque: {
    gap: 10,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  titulo: {
    fontFamily: fuentes.sans[600],
    fontSize: 14,
    color: colores.pizarra400,
  },
  cantidad: {
    fontFamily: fuentes.mono[500],
    ...tabular,
  },
  verTodos: {
    fontFamily: fuentes.sans[600],
    fontSize: 14,
    color: colores.blanco,
    textDecorationLine: 'underline',
  },
  // El carril llega hasta el borde derecho: la tarjeta cortada dice que hay más.
  carril: {
    marginRight: -(medidas.margen + 4),
  },
  tarjetas: {
    gap: 10,
    paddingRight: medidas.margen + 4,
  },
  tarjeta: {
    width: 232,
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: colores.papel,
  },
  apretada: {
    backgroundColor: colores.niebla,
  },
  momento: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  punto: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  textoMomento: {
    flexShrink: 1,
    fontFamily: fuentes.sans[600],
    fontSize: 13,
    color: colores.pizarra700,
  },
  nuevo: {
    marginLeft: 'auto',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radios.chip,
    backgroundColor: colores.lona,
  },
  textoNuevo: {
    fontFamily: fuentes.sans[600],
    fontSize: 12,
    color: colores.noche900,
  },
  nombre: {
    fontFamily: fuentes.display[600],
    fontSize: 17,
    color: colores.noche,
  },
  detalle: {
    fontFamily: fuentes.sans[400],
    fontSize: 13,
    color: colores.pizarra450,
  },
});
