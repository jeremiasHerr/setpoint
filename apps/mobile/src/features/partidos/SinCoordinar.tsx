import type { PartidoDelJugador } from '@setpoint/shared';
import { router } from 'expo-router';
import { Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { NombreJugador } from '../../components/NombreJugador';
import { Boton } from '../../components/Boton';
import { diasDelPlazo } from '../../lib/fechas';
import { colores, fuentes, tabular } from '../../lib/tokens';
import { enlaceDeWhatsApp } from './agrupar';
import { SinTelefono } from './SinTelefono';

function plazo(fechaLimite: string) {
  const dias = diasDelPlazo(fechaLimite);
  if (dias < 0) return 'venció el plazo';
  if (dias === 0) return 'vence hoy';
  return `vence en ${dias} ${dias === 1 ? 'día' : 'días'}`;
}

// Un partido sin fecha. El rojo aparece una sola vez en la pantalla y solo por vencimiento: en el
// que vence primero. Se coordina por WhatsApp ("Escribirle") y se anota en la app (F14).
export function SinCoordinar({ partido, urgente }: { partido: PartidoDelJugador; urgente: boolean }) {
  const { rival } = partido;
  if (!rival) return null;
  const rojo = urgente && partido.fechaLimite !== null;

  return (
    <View style={estilos.tarjeta}>
      {rojo && <View style={estilos.franja} />}
      <View style={estilos.cuerpo}>
        <View style={estilos.arriba}>
          <NombreJugador jugador={rival} style={estilos.rival} enFila />
          {partido.fechaLimite && (
            <Text style={[estilos.plazo, rojo && estilos.plazoRojo]}>{plazo(partido.fechaLimite)}</Text>
          )}
        </View>
        <Text style={estilos.texto}>
          {partido.instancia}. Todavía nadie anotó la fecha. La puede cargar cualquiera de los dos.
        </Text>
        <View style={estilos.botones}>
          {partido.accionDeFecha && (
            <View style={estilos.boton}>
              <Boton
                texto="Anotar la fecha"
                variante="organizador"
                onPress={() => router.push({ pathname: '/partido/[id]/fecha', params: { id: String(partido.id) } })}
              />
            </View>
          )}
          {rival.telefono && (
            <View style={estilos.boton}>
              <Boton texto="Escribirle" accessibilityRole="link" onPress={() => Linking.openURL(enlaceDeWhatsApp(rival.telefono!))} />
            </View>
          )}
        </View>
        {!rival.telefono && <SinTelefono nombre={rival.nombre} />}
        {/* Hay quien juega sin anotar la fecha: el resultado lo carga igual (decisión 127). */}
        {partido.puedeCargarResultado && (
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => router.push({ pathname: '/partido/[id]/resultado', params: { id: String(partido.id) } })}
            style={({ pressed }) => [estilos.enlace, pressed && estilos.apretado]}
          >
            <Text style={estilos.textoEnlace}>¿Ya lo jugaron? Cargar el resultado</Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    borderWidth: 1,
    backgroundColor: colores.papel,
    borderColor: colores.linea,
    borderRadius: 16,
    overflow: 'hidden',
  },
  franja: {
    height: 4,
    backgroundColor: colores.rojo,
  },
  cuerpo: {
    padding: 18,
    gap: 14,
  },
  arriba: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
  },
  rival: {
    flexShrink: 1,
    fontFamily: fuentes.sans[600],
    fontSize: 22,
    letterSpacing: -0.55,
    color: colores.noche,
  },
  plazo: {
    fontFamily: fuentes.mono[500],
    fontSize: 14,
    color: colores.pizarra500,
    ...tabular,
  },
  plazoRojo: {
    color: colores.rojoTexto,
  },
  botones: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  boton: {
    flex: 1,
  },
  texto: {
    fontFamily: fuentes.sans[400],
    fontSize: 16,
    lineHeight: 22,
    color: colores.pizarra500,
  },
  enlace: {
    alignSelf: 'center',
    paddingVertical: 4,
  },
  apretado: {
    opacity: 0.7,
  },
  textoEnlace: {
    fontFamily: fuentes.sans[500],
    fontSize: 15,
    color: colores.noche,
    textDecorationLine: 'underline',
  },
});
