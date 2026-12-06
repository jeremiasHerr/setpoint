// Mi zona (F07, F11): docs/pantallas/jugador/mi-zona.html. La matriz de todos contra todos y las
// posiciones con la línea de corte, de la zona del jugador en su torneo en curso. Con las zonas
// cerradas, arriba dice a qué cuadro pasó y lleva a verlo en la página en vivo.
import type { MiZona } from '@setpoint/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PelotaActualizando, tirarParaActualizar } from '../../components/Actualizar';
import { useEspacioBarra } from '../../components/BarraDePestanas';
import { Esqueleto } from '../../components/Esqueleto';
import { FranjaDelCircuito } from '../../features/auth/FranjaDelCircuito';
import { ErrorDeCarga } from '../../features/auth/ErrorDeCarga';
import { useSesion } from '../../features/auth/SesionProvider';
import { LeyendaDeZona, MatrizDeZona } from '../../features/zona/MatrizDeZona';
import { PosicionesDeZona } from '../../features/zona/PosicionesDeZona';
import { ResultadoDeLaZona } from '../../features/zona/ResultadoDeLaZona';
import { useMiZona } from '../../features/zona/useMiZona';
import { diasHasta } from '../../lib/fechas';
import { colores, fuentes, medidas, radios, tabular } from '../../lib/tokens';

// El doble W.O. también está resuelto: no se presentó ninguno (decisión 135).
const CON_RESULTADO = new Set(['JUGADA', 'WALKOVER', 'ABANDONO', 'DOBLE_WALKOVER']);

export default function Zona() {
  const espacioBarra = useEspacioBarra();
  const { perfil } = useSesion();
  // El torneo elegido va en la ruta: lo pone el selector y lo pone "Ver mi zona" desde un torneo.
  const { torneoId } = useLocalSearchParams<{ torneoId?: string }>();
  const consulta = useMiZona(torneoId);
  if (!perfil) return null;

  const torneos = consulta.data?.torneos ?? [];
  const elegido = consulta.data?.zona?.torneoId;

  return (
    <View style={estilos.pantalla}>
      <ScrollView
        contentContainerStyle={[estilos.contenido, { paddingBottom: espacioBarra }]}
        refreshControl={tirarParaActualizar(consulta.isRefetching, () => void consulta.refetch())}
      >
        <FranjaDelCircuito>
          {/* Con zona en más de un torneo, se elige cuál ver (decisión 182). */}
          {torneos.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.selector}>
              {torneos.map((t) => {
                const activo = t.torneoId === elegido;
                return (
                  <Pressable
                    key={t.torneoId}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: activo }}
                    onPress={() => router.setParams({ torneoId: String(t.torneoId) })}
                    style={[estilos.opcion, activo && estilos.opcionActiva]}
                  >
                    <Text style={[estilos.textoOpcion, activo && estilos.textoOpcionActiva]} numberOfLines={1}>
                      {t.nombre}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </FranjaDelCircuito>
        {consulta.isPending && <Esqueleto forma="lista" />}
        {consulta.error && <ErrorDeCarga error={consulta.error} que="tu zona" onReintentar={() => void consulta.refetch()} />}
        {consulta.data &&
          (consulta.data.zona ? (
            <Contenido zona={consulta.data.zona} jugadorId={perfil.jugador.id} />
          ) : (
            <Text style={estilos.aviso}>
              Todavía no estás en ninguna zona. Cuando la organización confirme el sorteo de tu torneo, la vas a ver acá.
            </Text>
          ))}
      </ScrollView>
      <PelotaActualizando visible={consulta.isRefetching} />
    </View>
  );
}

function Contenido({ zona, jugadorId }: { zona: MiZona; jugadorId: number }) {
  const jugados = zona.partidos.filter((p) => CON_RESULTADO.has(p.estado)).length;
  const faltan = zona.partidos.length - jugados;

  return (
    <>
      {/* Con las zonas cerradas, primero a qué cuadro pasó; la zona queda abajo, como terminó. */}
      {zona.cerrada && <ResultadoDeLaZona zona={zona} jugadorId={jugadorId} />}
      <View style={estilos.titulo}>
        <View style={estilos.nombreZona}>
          <Text style={estilos.textoTitulo}>Zona {zona.grupo}</Text>
          <Text style={estilos.jugados}>
            {jugados} de {zona.partidos.length} jugados
          </Text>
        </View>
        {faltan > 0 && zona.vence && <Plazo vence={zona.vence} />}
      </View>
      <Text style={estilos.torneo}>{zona.nombre}</Text>

      <MatrizDeZona filas={zona.filas} partidos={zona.partidos} />
      <LeyendaDeZona />
      <View style={estilos.separador} />
      <PosicionesDeZona zona={zona} jugadorId={jugadorId} />
    </>
  );
}

// Lo único en rojo de la pantalla, y solo si quedan partidos: el plazo de la zona.
function Plazo({ vence }: { vence: string }) {
  const dias = diasHasta(vence);
  const texto = dias < 0 ? 'venció' : dias === 0 ? 'vence hoy' : `${dias} ${dias === 1 ? 'día' : 'días'}`;
  return (
    <View style={estilos.plazo} accessibilityLabel={`Plazo de la zona: ${texto}`}>
      <Text style={estilos.textoPlazo}>{texto}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  selector: {
    gap: 6,
    padding: 4,
    borderRadius: radios.chip,
    borderWidth: 1,
    borderColor: colores.bordeNoche,
    backgroundColor: colores.noche2,
  },
  opcion: {
    height: 40,
    justifyContent: 'center',
    paddingHorizontal: 16,
    borderRadius: radios.chip,
  },
  opcionActiva: {
    backgroundColor: colores.papel,
  },
  textoOpcion: {
    fontFamily: fuentes.sans[600],
    fontSize: 14,
    color: colores.pizarra400,
  },
  textoOpcionActiva: {
    color: colores.noche900,
  },
  pantalla: {
    flex: 1,
    backgroundColor: colores.niebla,
  },
  contenido: {
    paddingHorizontal: medidas.margen,
    paddingTop: 0,
    paddingBottom: 28,
    gap: 18,
  },
  aviso: {
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    lineHeight: 22,
    color: colores.pizarra700,
  },
  titulo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: -12,
  },
  nombreZona: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 10,
  },
  textoTitulo: {
    fontFamily: fuentes.display[600],
    fontSize: 26,
    letterSpacing: -0.52,
    color: colores.noche,
  },
  jugados: {
    fontFamily: fuentes.mono[400],
    fontSize: 13,
    color: colores.pizarra500,
    ...tabular,
  },
  torneo: {
    fontFamily: fuentes.sans[400],
    fontSize: 14,
    color: colores.pizarra500,
  },
  plazo: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colores.rojoLinea,
    borderRadius: 999,
  },
  textoPlazo: {
    fontFamily: fuentes.mono[500],
    fontSize: 12,
    color: colores.rojoTexto,
    ...tabular,
  },
  separador: {
    height: 1,
    backgroundColor: colores.linea,
  },
});
