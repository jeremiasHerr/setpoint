import type { RankingDeLaFicha } from '@setpoint/shared';
import { StyleSheet, Text, View } from 'react-native';
import { colores, fuentes, tabular } from '../../lib/tokens';

const ALTO_MAXIMO = 100;
const ALTO_MINIMO = 2;

// Una barra por torneo del calendario, con los puntos vigentes de cada casillero; la mejor va en lona.
// Debajo de la abreviatura, los dos últimos números del año del casillero, si tiene puntos.
// sobreNoche: adentro de la franja noche de la ficha (decisión 191), con las barras en borde noche y
// los textos claros.
export function PuntosPorTorneo({ ranking, sobreNoche = false }: { ranking: RankingDeLaFicha; sobreNoche?: boolean }) {
  const { torneosDelCalendario, casilleros } = ranking;
  if (torneosDelCalendario.length === 0) return null;

  const barras = torneosDelCalendario.map((torneo) => ({
    torneo,
    puntos: casilleros.find((c) => c.etapaId === torneo.id)?.puntos ?? 0,
    anio: casilleros.find((c) => c.etapaId === torneo.id)?.anio,
  }));
  const maximo = Math.max(0, ...barras.map((b) => b.puntos));
  // Con un empate en el mejor, el primero del calendario.
  const mejor = maximo > 0 ? barras.find((b) => b.puntos === maximo) : undefined;
  const alto = (puntos: number) => (maximo > 0 ? Math.max(ALTO_MINIMO, Math.round((puntos / maximo) * ALTO_MAXIMO)) : ALTO_MINIMO);
  const n = sobreNoche ? noche : claro;

  return (
    <View style={estilos.seccion}>
      <Text style={[estilos.titulo, n.titulo]}>Puntos por torneo del calendario</Text>
      <View style={estilos.barras}>
        {barras.map(({ torneo, puntos, anio }) => {
          const esLaMejor = mejor?.torneo.id === torneo.id;
          return (
            <View key={torneo.id} accessible accessibilityLabel={`${torneo.nombre}${anio ? ` ${anio}` : ''}: ${puntos} puntos`} style={estilos.columna}>
              <Text style={[estilos.puntos, n.puntos, esLaMejor && [estilos.puntosMejor, n.puntosMejor], puntos === 0 && n.puntosCero]}>{puntos}</Text>
              <View style={[estilos.barra, n.barra, { height: alto(puntos) }, esLaMejor && estilos.barraMejor]} />
              {/* Sin año, la segunda línea queda vacía para que todas las barras arranquen a la misma altura. */}
              <Text style={[estilos.rotulo, n.rotulo, esLaMejor && n.rotuloMejor]}>
                {`${torneo.nombre.slice(0, 3).toLowerCase()}\n${anio ? String(anio).slice(-2) : ' '}`}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  seccion: { gap: 12 },
  titulo: { fontFamily: fuentes.sans[600], fontSize: 17, letterSpacing: -0.3 },
  barras: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 164 },
  columna: { flex: 1, alignItems: 'center', gap: 7 },
  puntos: { fontFamily: fuentes.mono[500], fontSize: 13, ...tabular },
  puntosMejor: { fontFamily: fuentes.mono[600] },
  barra: { width: '100%', borderTopLeftRadius: 5, borderTopRightRadius: 5 },
  barraMejor: { backgroundColor: colores.lona },
  rotulo: { fontFamily: fuentes.mono[400], fontSize: 11, lineHeight: 14, textAlign: 'center', ...tabular },
});

const claro = StyleSheet.create({
  titulo: { color: colores.noche },
  puntos: { color: colores.noche },
  puntosMejor: {},
  puntosCero: { color: colores.pizarra450 },
  barra: { backgroundColor: colores.linea },
  rotulo: { color: colores.pizarra500 },
  rotuloMejor: { color: colores.noche },
});

// Sobre noche, el número del mejor va en lima, como el puesto.
const noche = StyleSheet.create({
  titulo: { color: colores.blanco },
  puntos: { color: colores.blanco },
  puntosMejor: { color: colores.lona },
  puntosCero: { color: colores.pizarra400 },
  barra: { backgroundColor: colores.bordeNoche },
  rotulo: { color: colores.pizarra400 },
  rotuloMejor: { color: colores.blanco },
});
