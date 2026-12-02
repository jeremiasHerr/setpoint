// Un torneo de Tus torneos (decisión 182): cómo se juega, las fechas y, con la inscripción abierta,
// el cupo y el botón para anotarse. La inscripción sigue en la web (decisiones 130 y 132).
import type { TorneoDelJugador } from '@setpoint/shared';
import * as Linking from 'expo-linking';
import { router, useLocalSearchParams } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Boton } from '../../components/Boton';
import { Esqueleto } from '../../components/Esqueleto';
import { FranjaDeVuelta } from '../../components/FranjaDeVuelta';
import { ErrorDeCarga } from '../../features/auth/ErrorDeCarga';
import { detalleDelTorneo, marcaDelMomento, precio, rotuloDelMomento } from '../../features/torneos/textos';
import { useMisTorneos } from '../../features/torneos/useMisTorneos';
import { diaCorto } from '../../lib/fechas';
import { colores, fuentes, medidas, radios, tabular } from '../../lib/tokens';

export default function Torneo() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const consulta = useMisTorneos();
  const torneo = consulta.data?.torneos.find((t) => String(t.id) === id);

  return (
    <View style={estilos.pantalla}>
      <ScrollView
        contentContainerStyle={estilos.contenido}
        refreshControl={<RefreshControl refreshing={consulta.isRefetching} onRefresh={() => void consulta.refetch()} />}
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
    </View>
  );
}

function Contenido({ torneo }: { torneo: TorneoDelJugador }) {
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
            {/* Una marca por lugar, como la barra de marcas de la web: las ocupadas en lima. */}
            <View
              style={estilos.marcas}
              accessible
              accessibilityLabel={`${torneo.ocupados} de ${torneo.cupo} lugares ocupados`}
            >
              {Array.from({ length: torneo.cupo }, (_, i) => (
                <View key={i} style={[estilos.marca, i < torneo.ocupados && estilos.marcaOcupada]} />
              ))}
            </View>
            <Text style={estilos.textoCupo}>
              <Text style={estilos.numeroCupo}>{torneo.ocupados}</Text> de <Text style={estilos.numeroCupo}>{torneo.cupo}</Text>{' '}
              lugares · {libres === 0 ? 'cupo lleno' : <>quedan <Text style={estilos.numeroCupo}>{libres}</Text></>}
            </Text>
          </View>
        )}
      </FranjaDeVuelta>

      {torneo.miInscripcion && (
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

      <Acciones torneo={torneo} />
    </>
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
function Acciones({ torneo }: { torneo: TorneoDelJugador }) {
  const abrirLaWeb = () => void Linking.openURL(torneo.link);

  if (torneo.momento === 'inscripcion' && torneo.miInscripcion === null) {
    const texto = torneo.precio === 0 ? 'Inscribirme' : `Inscribirme por ${precio(torneo.precio)}`;
    return (
      <View style={estilos.acciones}>
        <Boton texto={texto} variante="principal" onPress={abrirLaWeb} />
        <Text style={estilos.ayuda}>Se abre la página del torneo, donde te anotás y pagás.</Text>
      </View>
    );
  }
  if (torneo.miInscripcion === 'reservando' || torneo.miInscripcion === 'aprobada') {
    return (
      <View style={estilos.acciones}>
        <Boton texto="Pagar en la página del torneo" variante="principal" onPress={abrirLaWeb} />
      </View>
    );
  }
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
    gap: 3,
    height: 20,
  },
  marca: {
    flex: 1,
    borderRadius: 2,
    backgroundColor: colores.bordeNoche,
  },
  marcaOcupada: {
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
