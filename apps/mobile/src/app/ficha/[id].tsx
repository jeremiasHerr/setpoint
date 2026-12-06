// Ficha del jugador en la app (F17): docs/pantallas/publico/ficha-y-cara-a-cara.html. Usa la misma
// ruta pública que la web y se abre desde el ranking (decisión 074). Ningún dato de contacto. Arriba,
// la franja noche con el nombre, los puntos, el puesto y los casilleros, como en la web (decisión 191).
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { PelotaActualizando, tirarParaActualizar } from '../../components/Actualizar';
import { Boton } from '../../components/Boton';
import { Esqueleto } from '../../components/Esqueleto';
import { FranjaDeVuelta } from '../../components/FranjaDeVuelta';
import { useSesion } from '../../features/auth/SesionProvider';
import { PartidosDeLaFicha } from '../../features/ficha/PartidosDeLaFicha';
import { PuntosPorTorneo } from '../../features/ficha/PuntosPorTorneo';
import { RecordDeLaFicha } from '../../features/ficha/RecordDeLaFicha';
import { TorneosDeLaFicha } from '../../features/ficha/TorneosDeLaFicha';
import { useFicha } from '../../features/ficha/useFicha';
import { ErrorApi } from '../../lib/api';
import { colores, fuentes, medidas, radios, tabular } from '../../lib/tokens';

function mensajeDeError(error: Error) {
  if (error instanceof ErrorApi && error.codigo === 'SIN_CONEXION') return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
  if (error instanceof ErrorApi && error.codigo === 'JUGADOR_NO_ENCONTRADO') return 'No encontramos a ese jugador.';
  return 'No pudimos cargar la ficha. Probá de nuevo en unos minutos.';
}

export default function Ficha() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { perfil } = useSesion();
  const consulta = useFicha(perfil?.organizacion.slug ?? '', id);
  const ficha = consulta.data;
  const ranking = ficha?.ranking;

  return (
    <View style={estilos.pantalla}>
      <ScrollView
        contentContainerStyle={estilos.contenido}
        refreshControl={tirarParaActualizar(consulta.isRefetching, () => void consulta.refetch())}
      >
        <FranjaDeVuelta
          titulo={ficha ? `${ficha.nombre} ${ficha.apellido}` : 'Ficha'}
          derecha={
            ficha?.categoria ? (
              <View style={estilos.categoria}>
                <Text style={estilos.textoCategoria}>{ficha.categoria}</Text>
              </View>
            ) : undefined
          }
        >
          {ranking && (
            <>
              <View style={estilos.numeros}>
                <View accessible accessibilityLabel={`${ranking.puntos} puntos`}>
                  <Text style={estilos.numero}>{ranking.puntos}</Text>
                  <Text style={estilos.rotuloNumero}>{ranking.puntos === 1 ? 'punto' : 'puntos'}</Text>
                </View>
                <View accessible accessibilityLabel={`Puesto ${ranking.puesto}`}>
                  <Text style={[estilos.numero, estilos.puesto]}>{ranking.puesto}º</Text>
                  <Text style={estilos.rotuloNumero}>{ficha.categoria ? `en ${ficha.categoria}` : 'en el ranking'}</Text>
                </View>
              </View>
              <PuntosPorTorneo ranking={ranking} sobreNoche />
            </>
          )}
        </FranjaDeVuelta>

        {consulta.isPending && <Esqueleto forma="lista" />}
        {consulta.error && <Text style={estilos.aviso}>{mensajeDeError(consulta.error)}</Text>}
        {ficha && (
          <>
            <RecordDeLaFicha record={ficha.record} />
            {/* En cualquier ficha, también la propia: con quién jugó, para comparar (decisión 143). */}
            <Boton
              texto="Comparar con otro jugador"
              variante="principal"
              onPress={() => router.push({ pathname: '/comparar/[id]', params: { id: String(ficha.jugadorId) } })}
            />
            {/* En la ficha de otro, su historial con quien la abre (F18). En la propia, no. */}
            {perfil && perfil.jugador.id !== ficha.jugadorId && (
              <Boton
                texto={`Cómo te fue con ${ficha.nombre}`}
                onPress={() => router.push({ pathname: '/rival/[id]', params: { id: String(ficha.jugadorId) } })}
              />
            )}
            <TorneosDeLaFicha torneos={ficha.torneos} consuelo={ficha.nombreCuadroConsuelo} />
            {/* Sin torneos no hay partidos: con el aviso de Torneos alcanza. */}
            {ficha.torneos.length > 0 && (
              <PartidosDeLaFicha jugadorId={ficha.jugadorId} partidos={ficha.partidos} consuelo={ficha.nombreCuadroConsuelo} />
            )}
          </>
        )}
      </ScrollView>
      <PelotaActualizando visible={consulta.isRefetching} />
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.niebla },
  contenido: { paddingHorizontal: medidas.margen, paddingBottom: 32, gap: 20 },
  aviso: { fontFamily: fuentes.sans[400], fontSize: 15, lineHeight: 22, color: colores.pizarra700 },
  categoria: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: radios.chip,
    borderWidth: 1,
    borderColor: colores.bordeNoche,
    backgroundColor: colores.noche2,
  },
  textoCategoria: { fontFamily: fuentes.sans[600], fontSize: 13, color: colores.blanco },
  numeros: { flexDirection: 'row', gap: 32 },
  numero: { fontFamily: fuentes.mono[500], fontSize: 40, lineHeight: 44, color: colores.blanco, ...tabular },
  // El puesto en lima, sobre noche (design.md §3).
  puesto: { color: colores.lona },
  rotuloNumero: { fontFamily: fuentes.sans[400], fontSize: 13, color: colores.pizarra400, marginTop: 2 },
});
