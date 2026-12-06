// Tus torneos (decisión 182): todos los torneos del jugador en el circuito, los del circuito y los
// sueltos, por momento. Se abre desde "Ver todos" en la franja de Cuándo juego.
import type { MomentoDelTorneo, TorneoDelJugador } from '@setpoint/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PelotaActualizando, tirarParaActualizar } from '../components/Actualizar';
import { Esqueleto } from '../components/Esqueleto';
import { FranjaDeVuelta } from '../components/FranjaDeVuelta';
import { ErrorDeCarga } from '../features/auth/ErrorDeCarga';
import { useSesion } from '../features/auth/SesionProvider';
import { detalleDelTorneo, marcaDelMomento } from '../features/torneos/textos';
import { useMisTorneos } from '../features/torneos/useMisTorneos';
import { colores, fuentes, medidas, radios } from '../lib/tokens';

type Filtro = 'todos' | 'circuito' | 'sueltos';

const FILTROS: { clave: Filtro; texto: string }[] = [
  { clave: 'todos', texto: 'Todos' },
  { clave: 'circuito', texto: 'Del circuito' },
  { clave: 'sueltos', texto: 'Sueltos' },
];

const GRUPOS: { momento: MomentoDelTorneo; titulo: string }[] = [
  { momento: 'en_juego', titulo: 'En juego' },
  { momento: 'inscripcion', titulo: 'Inscripción abierta' },
  { momento: 'por_sortear', titulo: 'Por sortear' },
  { momento: 'terminado', titulo: 'Terminados' },
];

export default function Torneos() {
  const { perfil } = useSesion();
  const consulta = useMisTorneos();
  const [filtro, setFiltro] = useState<Filtro>('todos');

  const torneos = (consulta.data?.torneos ?? []).filter(
    (t) => filtro === 'todos' || (filtro === 'sueltos' ? t.suelto : !t.suelto),
  );
  const haySueltos = consulta.data?.torneos.some((t) => t.suelto) ?? false;

  return (
    <View style={estilos.pantalla}>
      <ScrollView
        contentContainerStyle={estilos.contenido}
        refreshControl={tirarParaActualizar(consulta.isRefetching, () => void consulta.refetch())}
      >
        <FranjaDeVuelta titulo="Tus torneos" bajada={perfil?.organizacion.nombre}>
          <View style={estilos.filtros} accessibilityRole="tablist">
            {FILTROS.map((f) => {
              const activo = f.clave === filtro;
              return (
                <Pressable
                  key={f.clave}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: activo }}
                  onPress={() => setFiltro(f.clave)}
                  style={[estilos.filtro, activo && estilos.filtroActivo]}
                >
                  <Text style={[estilos.textoFiltro, activo && estilos.textoFiltroActivo]}>{f.texto}</Text>
                </Pressable>
              );
            })}
          </View>
        </FranjaDeVuelta>

        {consulta.isPending && <Esqueleto forma="lista" />}
        {consulta.error && <ErrorDeCarga error={consulta.error} que="tus torneos" onReintentar={() => void consulta.refetch()} />}
        {consulta.data && torneos.length === 0 && (
          <Text style={estilos.aviso}>
            {filtro === 'sueltos'
              ? 'No estás en ningún torneo suelto, y no hay ninguno con la inscripción abierta.'
              : 'No estás en ningún torneo, y no hay ninguno con la inscripción abierta.'}
          </Text>
        )}
        {GRUPOS.map(({ momento, titulo }) => {
          const delGrupo = torneos.filter((t) => t.momento === momento);
          if (delGrupo.length === 0) return null;
          return (
            <View key={momento} style={estilos.grupo}>
              <View style={estilos.tituloGrupo}>
                <View style={[estilos.marca, { backgroundColor: marcaDelMomento(delGrupo[0]) }]} />
                <Text style={estilos.textoGrupo}>{titulo}</Text>
              </View>
              <View style={estilos.lista}>
                {delGrupo.map((torneo, i) => (
                  <Fila key={torneo.id} torneo={torneo} ultima={i === delGrupo.length - 1} />
                ))}
              </View>
            </View>
          );
        })}
        {haySueltos && filtro !== 'circuito' && (
          <Text style={estilos.ayuda}>
            Los torneos sueltos no suman al ranking del circuito: tienen sus propias categorías y sus posiciones finales.
          </Text>
        )}
      </ScrollView>
      <PelotaActualizando visible={consulta.isRefetching} />
    </View>
  );
}

function Fila({ torneo, ultima }: { torneo: TorneoDelJugador; ultima: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${torneo.nombre}, ${torneo.suelto ? 'suelto' : 'del circuito'}. ${detalleDelTorneo(torneo)}`}
      onPress={() => router.push({ pathname: '/torneo/[id]', params: { id: String(torneo.id) } })}
      style={({ pressed }) => [estilos.fila, !ultima && estilos.filaConLinea, pressed && estilos.apretada]}
    >
      <View style={estilos.textosFila}>
        <View style={estilos.nombreFila}>
          <Text style={estilos.nombre} numberOfLines={1}>
            {torneo.nombre}
          </Text>
          {torneo.nuevo && (
            <View style={estilos.nuevo}>
              <Text style={estilos.textoNuevo}>nuevo</Text>
            </View>
          )}
        </View>
        <Text style={estilos.detalle} numberOfLines={1}>
          {torneo.categoria} · {detalleDelTorneo(torneo)}
        </Text>
      </View>
      {/* Del circuito, lleno; suelto, punteado: se distinguen sin depender del color. */}
      <View style={[estilos.tipo, torneo.suelto ? estilos.tipoSuelto : estilos.tipoCircuito]}>
        <Text style={[estilos.textoTipo, !torneo.suelto && estilos.textoTipoCircuito]}>
          {torneo.suelto ? 'suelto' : 'del circuito'}
        </Text>
      </View>
      <View style={estilos.chevron} />
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: colores.niebla,
  },
  contenido: {
    paddingHorizontal: medidas.margen,
    paddingBottom: 40,
    gap: 20,
  },
  filtros: {
    flexDirection: 'row',
    gap: 4,
    padding: 4,
    borderRadius: radios.chip,
    borderWidth: 1,
    borderColor: colores.bordeNoche,
    backgroundColor: colores.noche2,
  },
  filtro: {
    flex: 1,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radios.chip,
  },
  filtroActivo: {
    backgroundColor: colores.papel,
  },
  textoFiltro: {
    fontFamily: fuentes.sans[600],
    fontSize: 14,
    color: colores.pizarra400,
  },
  textoFiltroActivo: {
    color: colores.noche900,
  },
  aviso: {
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    lineHeight: 22,
    color: colores.pizarra700,
  },
  grupo: {
    gap: 10,
  },
  tituloGrupo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  marca: {
    width: 9,
    height: 9,
    borderRadius: 2,
  },
  textoGrupo: {
    fontFamily: fuentes.sans[600],
    fontSize: 17,
    color: colores.noche,
  },
  lista: {
    borderRadius: radios.tarjeta,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.papel,
    overflow: 'hidden',
  },
  fila: {
    minHeight: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  filaConLinea: {
    borderBottomWidth: 1,
    borderBottomColor: colores.lineaSuave,
  },
  apretada: {
    backgroundColor: colores.niebla,
  },
  textosFila: {
    flex: 1,
    gap: 3,
  },
  nombreFila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  nombre: {
    flexShrink: 1,
    fontFamily: fuentes.display[600],
    fontSize: 17,
    color: colores.noche,
  },
  nuevo: {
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
  detalle: {
    fontFamily: fuentes.sans[400],
    fontSize: 13,
    color: colores.pizarra450,
  },
  tipo: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: radios.chip,
    borderWidth: 1,
  },
  tipoCircuito: {
    backgroundColor: colores.noche,
    borderColor: colores.noche,
  },
  tipoSuelto: {
    backgroundColor: colores.papel,
    borderColor: colores.pizarra500,
    borderStyle: 'dashed',
  },
  textoTipo: {
    fontFamily: fuentes.sans[600],
    fontSize: 12,
    color: colores.noche,
  },
  textoTipoCircuito: {
    color: colores.blanco,
  },
  chevron: {
    width: 8,
    height: 8,
    marginRight: 2,
    borderRightWidth: 2,
    borderTopWidth: 2,
    borderColor: colores.pizarra450,
    transform: [{ rotate: '45deg' }],
  },
  ayuda: {
    fontFamily: fuentes.sans[400],
    fontSize: 13,
    lineHeight: 19,
    color: colores.pizarra450,
  },
});
