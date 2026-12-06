// Un torneo de Tus torneos (decisión 182): cómo se juega, las fechas y, con la inscripción abierta,
// el cupo y la inscripción, que se hace desde acá y vuelve acá después de pagar (decisión 198).
import type { TorneoDelJugador } from '@setpoint/shared';
import { useQueryClient } from '@tanstack/react-query';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Animated, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PelotaActualizando, tirarParaActualizar } from '../../components/Actualizar';
import { Boton } from '../../components/Boton';
import { Esqueleto } from '../../components/Esqueleto';
import { FranjaDeVuelta } from '../../components/FranjaDeVuelta';
import { ErrorDeCarga } from '../../features/auth/ErrorDeCarga';
import { Inscribirme } from '../../features/inscripcion/Inscribirme';
import { useInscripcionEnElTorneo, type InscripcionEnElTorneo } from '../../features/inscripcion/useInscripcionEnElTorneo';
import { detalleDelTorneo, marcaDelMomento, precio, rotuloDelMomento } from '../../features/torneos/textos';
import { useMisTorneos } from '../../features/torneos/useMisTorneos';
import { diaCorto } from '../../lib/fechas';
import { colores, fuentes, medidas, radios, tabular } from '../../lib/tokens';

export default function Torneo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const consulta = useMisTorneos();
  const queryClient = useQueryClient();
  const torneo = consulta.data?.torneos.find((t) => String(t.id) === id);

  // Además del torneo, cómo está su inscripción: si salió el pago, si le tocó un lugar.
  const actualizar = () => {
    void consulta.refetch();
    void queryClient.invalidateQueries({ queryKey: ['situacion-en-el-torneo'] });
    void queryClient.invalidateQueries({ queryKey: ['inscripcion-para-pagar'] });
  };

  return (
    <View style={estilos.pantalla}>
      <ScrollView
        contentContainerStyle={estilos.contenido}
        refreshControl={tirarParaActualizar(consulta.isRefetching, actualizar)}
      >
        {torneo ? (
          <Contenido torneo={torneo} />
        ) : (
          <>
            <FranjaDeVuelta titulo="El torneo" />
            {consulta.isPending && <Esqueleto forma="tarjeta" />}
            {consulta.error && <ErrorDeCarga error={consulta.error} que="el torneo" onReintentar={() => void consulta.refetch()} />}
            {consulta.data && <Text style={estilos.aviso}>Este torneo ya no está en tu lista.</Text>}
          </>
        )}
      </ScrollView>
      <PelotaActualizando visible={consulta.isRefetching} />
    </View>
  );
}

function Contenido({ torneo }: { torneo: TorneoDelJugador }) {
  const inscripcion = useInscripcionEnElTorneo(torneo);
  const abierta = torneo.momento === 'inscripcion';
  const libres = Math.max(0, torneo.cupo - torneo.ocupados);
  const jugadoresPorZona = torneo.cantidadGrupos > 0 ? Math.round(torneo.cupo / torneo.cantidadGrupos) : 0;

  return (
    <>
      <FranjaDeVuelta
        titulo={torneo.nombre}
        bajada={torneo.suelto ? `${torneo.categoria} · torneo suelto` : torneo.categoria}
        derecha={
          <View style={estilos.momento}>
            <View style={[estilos.punto, { backgroundColor: torneo.momento === 'en_juego' ? colores.azulClaro : marcaDelMomento(torneo) }]} />
            <Text style={estilos.textoMomento}>{rotuloDelMomento(torneo)}</Text>
          </View>
        }
      >
        {abierta && (
          <View style={estilos.cupo}>
            <MarcasDelCupo torneo={torneo} inscripcion={inscripcion} />
            <Text style={estilos.textoCupo}>
              <Text style={estilos.numeroCupo}>{torneo.ocupados}</Text> de <Text style={estilos.numeroCupo}>{torneo.cupo}</Text>{' '}
              lugares · {libres === 0 ? 'cupo lleno' : <>quedan <Text style={estilos.numeroCupo}>{libres}</Text></>}
            </Text>
          </View>
        )}
      </FranjaDeVuelta>

      {/* Lo que está en curso lo dice la inscripción, abajo, con lo que se puede hacer. */}
      {torneo.miInscripcion && (inscripcion.vista.tipo === 'nada' || inscripcion.vista.tipo === 'solicitada') && (
        <View style={estilos.tuInscripcion}>
          <Text style={estilos.rotulo}>Tu inscripción</Text>
          <Text style={estilos.valorInscripcion}>{detalleDelTorneo(torneo)}</Text>
        </View>
      )}

      <View style={estilos.datos}>
        <Dato rotulo="Inscripción" valor={precio(torneo.precio)} mono />
        {torneo.cierreInscripcion && <Dato rotulo={abierta ? 'Cierra la inscripción' : 'Cerró la inscripción'} valor={diaCorto(torneo.cierreInscripcion)} mono />}
        {torneo.fechaInicio && <Dato rotulo="Arrancan las zonas" valor={diaCorto(torneo.fechaInicio)} mono />}
        <Dato
          rotulo="Cómo se juega"
          valor={`${torneo.cantidadGrupos} ${torneo.cantidadGrupos === 1 ? 'zona' : 'zonas'} de ${jugadoresPorZona} y ${torneo.tieneComplementaria ? 'dos cuadros' : 'un cuadro'}`}
          ultimo
        />
      </View>

      {torneo.suelto && (
        <Text style={estilos.ayuda}>Es un torneo suelto: no suma al ranking del circuito.</Text>
      )}

      <Acciones torneo={torneo} inscripcion={inscripcion} />
    </>
  );
}

// Una marca por lugar, como la barra de marcas de la web: las ocupadas en lima. La suya va levantada,
// como la marca en juego del logo (decisión 105): con el borde lima mientras la tiene guardada, y
// llena cuando pagó. Llenarse al confirmarse el pago es la única animación de la pantalla.
function MarcasDelCupo({ torneo, inscripcion }: { torneo: TorneoDelJugador; inscripcion: InscripcionEnElTorneo }) {
  const { tuLugar, recienPagado } = inscripcion;
  const llenado = useRef(new Animated.Value(tuLugar === 'pagado' ? 1 : 0)).current;

  useEffect(() => {
    if (tuLugar !== 'pagado' || !recienPagado) {
      llenado.setValue(tuLugar === 'pagado' ? 1 : 0);
      return;
    }
    let animacion: Animated.CompositeAnimation | undefined;
    let vigente = true;
    void AccessibilityInfo.isReduceMotionEnabled().then((reducir) => {
      if (!vigente) return;
      if (reducir) {
        llenado.setValue(1);
        return;
      }
      animacion = Animated.spring(llenado, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true });
      animacion.start();
    });
    return () => {
      vigente = false;
      animacion?.stop();
    };
  }, [tuLugar, recienPagado, llenado]);

  // La suya es la última ocupada: la que acaba de entrar.
  const propia = tuLugar ? Math.min(Math.max(torneo.ocupados, 1), torneo.cupo) - 1 : -1;
  const suya = tuLugar === 'guardado' ? ', uno guardado para vos' : tuLugar === 'pagado' ? ', uno es el tuyo' : '';

  return (
    <View style={estilos.marcas} accessible accessibilityLabel={`${torneo.ocupados} de ${torneo.cupo} lugares ocupados${suya}`}>
      {Array.from({ length: torneo.cupo }, (_, i) =>
        i === propia ? (
          <View key={i} style={[estilos.marca, estilos.marcaPropia]}>
            <Animated.View style={[estilos.rellenoPropio, { opacity: llenado, transform: [{ scaleY: llenado }] }]} />
          </View>
        ) : (
          <View key={i} style={[estilos.marca, i < torneo.ocupados && estilos.marcaOcupada]} />
        ),
      )}
    </View>
  );
}

function Dato({ rotulo, valor, mono = false, ultimo = false }: { rotulo: string; valor: string; mono?: boolean; ultimo?: boolean }) {
  return (
    <View style={[estilos.dato, !ultimo && estilos.datoConLinea]}>
      <Text style={estilos.rotuloDato}>{rotulo}</Text>
      <Text style={[estilos.valorDato, mono && estilos.valorMono]}>{valor}</Text>
    </View>
  );
}

// Lo que se puede hacer desde acá, según en qué momento está el torneo y su inscripción.
function Acciones({ torneo, inscripcion }: { torneo: TorneoDelJugador; inscripcion: InscripcionEnElTorneo }) {
  const abrirLaWeb = () => void Linking.openURL(torneo.link);

  // Inscribirse, pagar o esperar en la lista, desde la app (decisión 198).
  if (inscripcion.vista.tipo !== 'nada') return <Inscribirme torneo={torneo} inscripcion={inscripcion} />;
  if (torneo.momento === 'en_juego' && torneo.fase === 'zonas') {
    return (
      <View style={estilos.acciones}>
        <Boton texto="Ver mi zona" variante="principal" onPress={() => router.navigate({ pathname: '/zona', params: { torneoId: String(torneo.id) } })}
        />
        <Boton texto="Ver la página del torneo" onPress={abrirLaWeb} />
      </View>
    );
  }
  if (torneo.momento === 'en_juego' || torneo.momento === 'terminado') {
    return (
      <View style={estilos.acciones}>
        <Boton
          texto="Ver los cuadros"
          variante="principal"
          onPress={() => router.push({ pathname: '/cuadros/[id]', params: { id: String(torneo.id) } })}
        />
        <Boton texto="Ver la página del torneo" onPress={abrirLaWeb} />
      </View>
    );
  }
  return (
    <View style={estilos.acciones}>
      <Boton texto="Ver la página del torneo" onPress={abrirLaWeb} />
    </View>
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
    gap: 18,
  },
  aviso: {
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    lineHeight: 22,
    color: colores.pizarra700,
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
    fontFamily: fuentes.sans[600],
    fontSize: 14,
    color: colores.blanco,
  },
  cupo: {
    gap: 8,
  },
  marcas: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
    height: 26,
  },
  marca: {
    flex: 1,
    height: 20,
    borderRadius: 2,
    backgroundColor: colores.bordeNoche,
  },
  marcaOcupada: {
    backgroundColor: colores.lona,
  },
  // Levantada como la marca en juego del logo.
  marcaPropia: {
    height: 26,
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: colores.lona,
    backgroundColor: colores.noche,
  },
  rellenoPropio: {
    ...StyleSheet.absoluteFill,
    transformOrigin: 'bottom',
    backgroundColor: colores.lona,
  },
  textoCupo: {
    fontFamily: fuentes.sans[400],
    fontSize: 14,
    color: colores.pizarra400,
  },
  numeroCupo: {
    fontFamily: fuentes.mono[500],
    color: colores.blanco,
    ...tabular,
  },
  tuInscripcion: {
    gap: 2,
    padding: 14,
    borderRadius: radios.tarjeta,
    backgroundColor: colores.lonaFondo,
  },
  rotulo: {
    fontFamily: fuentes.sans[500],
    fontSize: 13,
    color: colores.pizarra500,
  },
  valorInscripcion: {
    fontFamily: fuentes.sans[600],
    fontSize: 16,
    color: colores.noche,
  },
  datos: {
    paddingHorizontal: 16,
    borderRadius: radios.tarjeta,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.papel,
  },
  dato: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  datoConLinea: {
    borderBottomWidth: 1,
    borderBottomColor: colores.lineaSuave,
  },
  rotuloDato: {
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    color: colores.pizarra450,
  },
  valorDato: {
    flexShrink: 1,
    textAlign: 'right',
    fontFamily: fuentes.sans[500],
    fontSize: 15,
    color: colores.noche,
  },
  valorMono: {
    fontFamily: fuentes.mono[500],
    ...tabular,
  },
  acciones: {
    gap: 10,
  },
  ayuda: {
    fontFamily: fuentes.sans[400],
    fontSize: 13,
    lineHeight: 19,
    color: colores.pizarra450,
  },
});
