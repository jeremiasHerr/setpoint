import type { TorneoDelJugador } from '@setpoint/shared';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { Boton } from '../../components/Boton';
import { Esqueleto } from '../../components/Esqueleto';
import { colores, fuentes, radios, tabular } from '../../lib/tokens';
import { ErrorDeCarga } from '../auth/ErrorDeCarga';
import { Vence } from '../cuenta/piezas';
import { precio } from '../torneos/textos';
import type { InscripcionEnElTorneo } from './useInscripcionEnElTorneo';

type Props = { torneo: TorneoDelJugador; inscripcion: InscripcionEnElTorneo };

// La inscripción en la pantalla del torneo (decisión 198), como el estado "con la sesión iniciada"
// de docs/pantallas/jugador/el-torneo.html: el botón dice con qué nombre se inscribe y va directo al
// pago. Los estados después del pago son los de inscripcion-y-pago.html.
export function Inscribirme({ torneo, inscripcion }: Props) {
  const { vista, fallo, error, ocupado } = inscripcion;
  const conPrecio = torneo.precio > 0;
  const monto = precio(torneo.precio);

  return (
    <View style={estilos.bloque}>
      {fallo && (
        <View style={estilos.caja} accessibilityLiveRegion="polite">
          <Text style={estilos.tituloCaja}>{fallo === 'rechazado' ? 'MercadoPago no aprobó el pago' : 'Venció la reserva'}</Text>
          <Text style={estilos.texto}>
            {fallo === 'rechazado'
              ? 'No se te cobró nada y el lugar se liberó. Podés probar de nuevo con otra tarjeta o con dinero en tu cuenta de MercadoPago.'
              : 'El lugar volvió a quedar libre y no se te cobró nada.'}
          </Text>
        </View>
      )}

      {vista.tipo === 'cargando' && <Esqueleto forma="tarjeta" />}
      {vista.tipo === 'error' && <ErrorDeCarga error={vista.error} que="tu inscripción" onReintentar={vista.reintentar} />}

      {vista.tipo === 'inscribirme' && (
        <>
          <Boton
            texto={inscripcion.abriendoElPago ? 'Guardando tu lugar…' : conPrecio ? `Inscribirme por ${monto}` : 'Inscribirme'}
            variante="principal"
            onPress={inscripcion.inscribirme}
            disabled={ocupado}
          />
          <Text style={estilos.ayuda}>
            Te inscribís como <Text style={estilos.nombre}>{inscripcion.nombre}</Text>.{' '}
            {conPrecio ? 'Pagás en MercadoPago y volvés acá.' : 'Es gratis: quedás inscripto con este toque.'}
          </Text>
        </>
      )}

      {vista.tipo === 'lista_de_espera' && (
        <>
          <Text style={estilos.texto}>
            No quedan lugares. Si alguien se baja y te toca, te llega un email y tenés{' '}
            <Text style={estilos.numero}>{vista.horas}</Text> horas para pagar. Hasta entonces no pagás nada.
          </Text>
          <Boton texto="Anotarme en la lista de espera" variante="principal" onPress={inscripcion.anotarme} disabled={ocupado} />
        </>
      )}

      {vista.tipo === 'sin_lugares' && <Text style={estilos.texto}>No quedan lugares, y este torneo no tiene lista de espera.</Text>}

      {(vista.tipo === 'reservando' || vista.tipo === 'aprobada') && (
        <>
          <View style={estilos.tarjeta}>
            <Text style={estilos.tituloCaja}>{vista.tipo === 'aprobada' ? 'Te aprobaron' : 'Tu lugar está guardado'}</Text>
            <Text style={estilos.texto}>
              {vista.tipo === 'aprobada' ? (
                'Pagá para confirmar tu lugar: te lo guardamos unos minutos desde que tocás Pagar.'
              ) : vista.vence ? (
                <>
                  Pagá <Vence iso={vista.vence} /> o se libera para otro.
                </>
              ) : (
                'Pagá para confirmar tu inscripción.'
              )}
            </Text>
          </View>
          <Boton
            texto={inscripcion.abriendoElPago ? 'Abriendo MercadoPago…' : `Pagar ${monto}`}
            variante="principal"
            onPress={inscripcion.pagar}
            disabled={ocupado}
          />
        </>
      )}

      {vista.tipo === 'confirmando' && (
        <>
          <View style={estilos.tarjeta} accessibilityLiveRegion="polite">
            <View style={estilos.fila}>
              <ActivityIndicator color={colores.noche} />
              <Text style={estilos.tituloCaja}>Confirmando el pago</Text>
            </View>
            <Text style={estilos.texto}>MercadoPago nos tiene que avisar que salió bien. Suele tardar unos segundos.</Text>
            {vista.vence && (
              <Text style={estilos.ayuda}>
                Si cerraste sin pagar, tu lugar sigue guardado <Vence iso={vista.vence} />.
              </Text>
            )}
          </View>
          <Boton texto="Volver a abrir el pago" onPress={inscripcion.pagar} disabled={ocupado} />
        </>
      )}

      {/* Sin credenciales de MercadoPago (decisiones 053 y 138). Ningún jugador real ve esto. */}
      {vista.tipo === 'simulado' && (
        <>
          <View style={estilos.caja}>
            <Text style={estilos.tituloCaja}>Pago simulado</Text>
            <Text style={estilos.texto}>En esta instalación el pago es de prueba: no se cobra nada. Elegí cómo termina el pago.</Text>
          </View>
          <Boton texto="Simular pago aprobado" variante="principal" onPress={() => inscripcion.simular('aprobado')} disabled={ocupado} />
          <Boton texto="Simular pago rechazado" onPress={() => inscripcion.simular('rechazado')} disabled={ocupado} />
        </>
      )}

      {vista.tipo === 'listo' && (
        <View style={[estilos.tarjeta, estilos.listo]} accessibilityLiveRegion="polite">
          <Text style={estilos.tituloListo} accessibilityRole="header">
            Listo, estás inscripto
          </Text>
          <Text style={estilos.texto}>
            Te mandamos el comprobante a <Text style={estilos.nombre}>{vista.email}</Text>. Cuando se sorteen las zonas, tus partidos
            aparecen en Cuándo juego.
          </Text>
        </View>
      )}

      {vista.tipo === 'en_lista' && (
        <View style={estilos.tarjeta}>
          <Text style={estilos.tituloCaja}>
            {vista.puesto !== null ? (
              <>
                <Text style={estilos.numero}>{vista.puesto}°</Text> en la lista de espera
              </>
            ) : (
              'Estás en la lista de espera'
            )}
          </Text>
          <Text style={estilos.texto}>
            Si se libera un lugar y te toca, te llega un email y tenés <Text style={estilos.numero}>{vista.horas}</Text> horas para
            pagar. La lista termina cuando se sortean las zonas.
          </Text>
        </View>
      )}

      {/* El rojo es solo para vencimientos (design.md §3): los errores van en gris sobre fondo. */}
      {error && (
        <Text style={estilos.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  bloque: {
    gap: 12,
  },
  tarjeta: {
    gap: 6,
    padding: 16,
    borderRadius: radios.tarjeta,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.papel,
  },
  listo: {
    borderColor: colores.lonaFondo,
    backgroundColor: colores.lonaFondo,
  },
  caja: {
    gap: 4,
    padding: 14,
    borderRadius: radios.control,
    backgroundColor: colores.lineaSuave,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tituloCaja: {
    fontFamily: fuentes.sans[600],
    fontSize: 17,
    color: colores.noche,
  },
  tituloListo: {
    fontFamily: fuentes.display[600],
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.44,
    color: colores.noche,
  },
  texto: {
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    lineHeight: 22,
    color: colores.pizarra700,
  },
  ayuda: {
    fontFamily: fuentes.sans[400],
    fontSize: 14,
    lineHeight: 20,
    color: colores.pizarra450,
  },
  nombre: {
    fontFamily: fuentes.sans[600],
    color: colores.noche,
  },
  numero: {
    fontFamily: fuentes.mono[500],
    color: colores.noche,
    ...tabular,
  },
  error: {
    fontFamily: fuentes.sans[500],
    fontSize: 15,
    lineHeight: 21,
    color: colores.pizarra700,
    backgroundColor: colores.lineaSuave,
    borderRadius: radios.control,
    paddingHorizontal: 14,
    paddingVertical: 12,
    overflow: 'hidden',
  },
});
