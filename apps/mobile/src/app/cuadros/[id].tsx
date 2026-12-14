// Los cuadros en la app (F11, decisión 136): una ronda a la vez, como en el celular de la web
// (decisión 038), con la franja noche y la línea de con quién juega si gana (decisión 182).
import type { ClaveCuadro, CuadroEliminatorio, JugadorDelCuadro, PartidoDelCuadro } from '@setpoint/shared';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { NombreJugador } from '../../components/NombreJugador';
import { tirarParaActualizar } from '../../components/Actualizar';
import { FranjaDeVuelta } from '../../components/FranjaDeVuelta';
import { Esqueleto } from '../../components/Esqueleto';
import { useSesion } from '../../features/auth/SesionProvider';
import {
  lugaresDeLaRonda,
  marcadorDelLado,
  rondaParaAbrir,
  rotuloDelPaseDirecto,
  rotuloDeRonda,
  siGanas,
  tieneResultado,
} from '../../features/cuadros/cuadro';
import { useCuadros } from '../../features/cuadros/useCuadros';
import { ErrorApi } from '../../lib/api';
import { diaYHora } from '../../lib/fechas';
import { colores, fuentes, medidas, radios, tabular } from '../../lib/tokens';

function mensajeDeError(error: Error) {
  if (error instanceof ErrorApi && error.codigo === 'SIN_CONEXION') return 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.';
  if (error instanceof ErrorApi && error.codigo === 'TORNEO_NO_ENCONTRADO') return 'No encontramos ese torneo.';
  return 'No pudimos cargar los cuadros. Probá de nuevo en unos minutos.';
}

export default function Cuadros() {
  const { id, cuadro: pedido } = useLocalSearchParams<{ id: string; cuadro?: ClaveCuadro }>();
  const { perfil } = useSesion();
  const consulta = useCuadros(perfil?.organizacion.slug ?? '', id);
  const datos = consulta.data;
  const [elegido, setElegido] = useState<ClaveCuadro | null>(pedido ?? null);
  const cuadro = datos?.cuadros.find((c) => c.cuadro === elegido) ?? datos?.cuadros[0];
  const nombreDe = (clave: ClaveCuadro) => (clave === 'campeonato' ? 'Campeonato' : (datos?.nombreCuadroConsuelo ?? ''));

  return (
    <View style={estilos.pantalla}>
      <ScrollView
        contentContainerStyle={estilos.contenido}
        refreshControl={tirarParaActualizar(consulta.isRefetching, () => void consulta.refetch())}
      >
        <FranjaDeVuelta titulo="Cuadros" bajada={datos?.nombre}>
          {/* Cada cuadro con su color de design.md: ámbar el principal, petróleo el consuelo. */}
          {datos && datos.cuadros.length > 1 && (
            <View style={estilos.selector} accessibilityRole="tablist">
              {datos.cuadros.map((c) => {
                const activo = c.cuadro === cuadro?.cuadro;
                const principal = c.cuadro === 'campeonato';
                return (
                  <Pressable
                    key={c.cuadro}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: activo }}
                    onPress={() => setElegido(c.cuadro)}
                    style={[estilos.opcion, activo && (principal ? estilos.opcionPrincipal : estilos.opcionConsuelo)]}
                  >
                    <Text
                      style={[estilos.textoOpcion, activo && (principal ? estilos.textoPrincipal : estilos.textoConsuelo)]}
                      numberOfLines={1}
                    >
                      {nombreDe(c.cuadro)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </FranjaDeVuelta>

        {consulta.isPending && <Esqueleto forma="lista" />}
        {consulta.error && <Text style={estilos.aviso}>{mensajeDeError(consulta.error)}</Text>}
        {cuadro && <CuadroPorRonda key={cuadro.cuadro} cuadro={cuadro} jugadorId={perfil?.jugador.id} />}
        {datos && datos.cuadros.length === 0 && <Text style={estilos.aviso}>Este torneo todavía no tiene cuadros.</Text>}
      </ScrollView>
    </View>
  );
}

// Abre en la ronda donde juega o jugó por última vez quien mira; si no está, en la que se juega.
function CuadroPorRonda({ cuadro, jugadorId }: { cuadro: CuadroEliminatorio; jugadorId: number | undefined }) {
  const [ronda, setRonda] = useState(() => rondaParaAbrir(cuadro, jugadorId));
  const rondas = Array.from({ length: cuadro.rondas }, (_, i) => i + 1);

  const camino = siGanas(cuadro, ronda, jugadorId);

  return (
    <View style={estilos.cuadro}>
      <View style={estilos.rondas} accessibilityRole="tablist">
        {rondas.map((r) => {
          const activa = r === ronda;
          return (
            <Pressable
              key={r}
              accessibilityRole="tab"
              accessibilityState={{ selected: activa }}
              onPress={() => setRonda(r)}
              style={({ pressed }) => [estilos.ronda, activa ? estilos.rondaActiva : pressed && estilos.rondaApretada]}
            >
              <Text style={[estilos.textoRonda, activa && estilos.textoRondaActiva]} numberOfLines={1}>
                {rotuloDeRonda(r, cuadro.rondas)}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {camino && (
        <View style={estilos.camino}>
          <View style={estilos.caminoRaya} />
          <Text style={estilos.caminoTexto}>{camino}</Text>
        </View>
      )}
      {lugaresDeLaRonda(cuadro, ronda).map((lugar, i) =>
        lugar?.tipo === 'partido' ? (
          <TarjetaPartido key={lugar.partido.id} partido={lugar.partido} jugadorId={jugadorId} />
        ) : lugar?.tipo === 'pase' ? (
          <View key={`pase-${i}`} style={estilos.pase}>
            <NombreJugador jugador={lugar.jugador} style={estilos.paseNombre} />
            <Text style={estilos.paseRotulo}>{rotuloDelPaseDirecto(cuadro.rondas)}</Text>
          </View>
        ) : null,
      )}
    </View>
  );
}

function TarjetaPartido({ partido, jugadorId }: { partido: PartidoDelCuadro; jugadorId: number | undefined }) {
  const jugado = tieneResultado(partido);
  const esMio = partido.jugadorA?.jugadorId === jugadorId || partido.jugadorB?.jugadorId === jugadorId;
  const pie = jugado ? null : partido.fechaAcordada ? diaYHora(partido.fechaAcordada) : partido.jugadorA && partido.jugadorB ? 'a coordinar' : null;

  return (
    <View style={[estilos.tarjeta, esMio && estilos.tarjetaMia]}>
      <Fila jugador={partido.jugadorA} gano={jugado && partido.ganadorId === partido.jugadorA?.jugadorId} marcador={marcadorDelLado(partido, 'A')} jugadorId={jugadorId} />
      <View style={estilos.separador} />
      <Fila jugador={partido.jugadorB} gano={jugado && partido.ganadorId === partido.jugadorB?.jugadorId} marcador={marcadorDelLado(partido, 'B')} jugadorId={jugadorId} />
      {pie && <Text style={estilos.pie}>{pie}</Text>}
    </View>
  );
}

function Fila({ jugador, gano, marcador, jugadorId }: { jugador: JugadorDelCuadro | null; gano: boolean; marcador: string; jugadorId: number | undefined }) {
  const vos = jugador !== null && jugador.jugadorId === jugadorId;
  return (
    <View style={[estilos.fila, gano && estilos.filaGanadora]}>
      {jugador ? (
        <NombreJugador
          jugador={jugador}
          style={[estilos.nombre, gano && estilos.ganador]}
          enFila
          sufijo={vos && <Text style={estilos.vos}> · vos</Text>}
        />
      ) : (
        <Text style={[estilos.nombre, estilos.aDefinir]}>a definir</Text>
      )}
      <Text style={[estilos.marcador, gano && estilos.marcadorGanador]}>{marcador}</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: colores.niebla },
  contenido: { paddingHorizontal: medidas.margen, paddingBottom: 40, gap: 18 },
  aviso: { fontFamily: fuentes.sans[400], fontSize: 15, lineHeight: 22, color: colores.pizarra700 },
  selector: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: radios.chip,
    borderWidth: 1,
    borderColor: colores.bordeNoche,
    backgroundColor: colores.noche2,
  },
  opcion: { flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, borderRadius: radios.chip },
  opcionPrincipal: { backgroundColor: colores.ambarFondo },
  opcionConsuelo: { backgroundColor: colores.petroleoFondo },
  textoOpcion: { fontFamily: fuentes.sans[600], fontSize: 14, color: colores.pizarra400 },
  textoPrincipal: { color: colores.ambar },
  textoConsuelo: { color: colores.petroleo },
  cuadro: { gap: 12 },
  rondas: { flexDirection: 'row', gap: 6 },
  ronda: {
    flex: 1,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radios.tarjeta,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.papel,
  },
  rondaActiva: { backgroundColor: colores.noche, borderColor: colores.noche },
  rondaApretada: { backgroundColor: colores.niebla },
  textoRonda: { fontFamily: fuentes.sans[600], fontSize: 14, color: colores.noche },
  textoRondaActiva: { color: colores.blanco },
  camino: {
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: radios.tarjeta,
    backgroundColor: colores.lonaFondo,
  },
  caminoRaya: { width: 4, borderRadius: 2, backgroundColor: colores.noche },
  caminoTexto: { flex: 1, fontFamily: fuentes.sans[400], fontSize: 14, lineHeight: 20, color: colores.noche },
  tarjeta: {
    backgroundColor: colores.papel,
    borderWidth: 1,
    borderColor: colores.linea,
    borderRadius: radios.tarjeta,
    overflow: 'hidden',
  },
  // Su propio partido, con el borde noche: es lo que vino a buscar.
  tarjetaMia: { borderColor: colores.noche, borderWidth: 2 },
  separador: { height: 1, backgroundColor: colores.lineaSuave },
  fila: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 46, paddingHorizontal: 14 },
  // El ganador, en lima claro como la celda ganada de la zona (design.md §6).
  filaGanadora: { backgroundColor: colores.lonaFondo },
  nombre: { fontFamily: fuentes.sans[400], fontSize: 16, color: colores.pizarra700 },
  aDefinir: { color: colores.pizarra450 },
  ganador: { fontFamily: fuentes.sans[600], color: colores.noche },
  vos: { fontFamily: fuentes.sans[400], fontSize: 14, color: colores.pizarra500 },
  marcador: { fontFamily: fuentes.mono[500], fontSize: 15, color: colores.pizarra500, ...tabular },
  marcadorGanador: { fontFamily: fuentes.mono[600], color: colores.noche },
  pie: { fontFamily: fuentes.sans[400], fontSize: 13, color: colores.pizarra500, paddingHorizontal: 14, paddingVertical: 8 },
  // Quien pasa directo por un bye: tenue, sin borde de tarjeta (decisión 083).
  pase: { backgroundColor: colores.lineaSuave, borderRadius: radios.tarjeta, paddingHorizontal: 14, paddingVertical: 12, gap: 2 },
  paseNombre: { fontFamily: fuentes.sans[500], fontSize: 16, color: colores.pizarra700 },
  paseRotulo: { fontFamily: fuentes.sans[400], fontSize: 13, color: colores.pizarra500 },
});
