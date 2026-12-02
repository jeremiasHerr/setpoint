import { alConsuelo, consueloEnFrase, type MiZona } from '@setpoint/shared';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colores, fuentes, radios, tabular } from '../../lib/tokens';

// Con las zonas cerradas, lo primero de Mi zona: a qué cuadro pasó el jugador y cómo verlo. Los
// cuadros se abren en la app, en el suyo y en la ronda donde juega (decisión 136). Va en papel,
// debajo de la franja noche, con el puesto en lima si clasificó (decisión 181).
export function ResultadoDeLaZona({ zona, jugadorId }: { zona: MiZona; jugadorId: number }) {
  const fila = zona.filas.find((f) => f.jugadorId === jugadorId);
  if (!fila) return null;

  const titulo =
    fila.destino === 'campeonato'
      ? 'Clasificaste a Campeonato'
      : fila.destino === 'complementaria'
        ? `Pasaste ${alConsuelo(zona.nombreCuadroConsuelo)}`
        : 'Terminaste la zona';

  return (
    <View style={estilos.tarjeta}>
      <View
        style={[estilos.puesto, fila.destino === 'campeonato' && estilos.puestoClasificado]}
        accessible
        accessibilityLabel={`Saliste ${fila.posicion}º en la zona`}
      >
        <Text style={estilos.numero}>{fila.posicion}º</Text>
      </View>
      <View style={estilos.textos}>
        <Text style={estilos.titulo}>{titulo}</Text>
        {fila.destino === null && (
          <Text style={estilos.detalle}>Sin {consueloEnFrase(zona.nombreCuadroConsuelo)}, tu torneo terminó acá.</Text>
        )}
        <Pressable
          accessibilityRole="link"
          hitSlop={10}
          onPress={() =>
            router.push({
              pathname: '/cuadros/[id]',
              params: { id: String(zona.torneoId), ...(fila.destino ? { cuadro: fila.destino } : {}) },
            })
          }
          style={({ pressed }) => pressed && estilos.apretado}
        >
          <Text style={estilos.enlace}>{fila.destino ? 'Ver el cuadro' : 'Ver los cuadros'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 18,
    borderRadius: radios.superficie,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.papel,
  },
  puesto: {
    width: 64,
    height: 64,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colores.niebla,
  },
  puestoClasificado: {
    backgroundColor: colores.lona,
  },
  numero: {
    fontFamily: fuentes.mono[600],
    fontSize: 26,
    color: colores.noche900,
    ...tabular,
  },
  textos: {
    flex: 1,
    gap: 6,
  },
  titulo: {
    fontFamily: fuentes.display[600],
    fontSize: 21,
    lineHeight: 25,
    color: colores.noche,
  },
  detalle: {
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    lineHeight: 21,
    color: colores.pizarra500,
  },
  enlace: {
    fontFamily: fuentes.sans[600],
    fontSize: 16,
    color: colores.noche,
    textDecorationLine: 'underline',
  },
  apretado: {
    opacity: 0.6,
  },
});
