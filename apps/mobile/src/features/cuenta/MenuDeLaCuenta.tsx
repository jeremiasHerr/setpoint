import { telefonoDeLaCuentaSchema } from '@setpoint/shared';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Boton } from '../../components/Boton';
import { Campo } from '../../components/Campo';
import { ErrorApi } from '../../lib/api';
import { colores, fuentes, radios, tabular } from '../../lib/tokens';
import { useSesion } from '../auth/SesionProvider';
import { useGuardarTelefono as useMostrarTelefono, useMisPartidos, usePasarTelefono } from '../partidos/useMisPartidos';
import { useGuardarTelefono } from './useGuardarTelefono';

// Las iniciales del jugador, en el círculo de la franja: "Dana García" → "DG".
function iniciales(nombre: string, apellido: string) {
  return `${nombre.trim()[0] ?? ''}${apellido.trim()[0] ?? ''}`.toUpperCase() || '·';
}

// El círculo con las iniciales, a la derecha de la franja noche, y el menú de la cuenta que abre
// (decisión 184): su teléfono, si sus rivales lo ven, y cerrar sesión.
export function BotonDeLaCuenta() {
  const { perfil } = useSesion();
  const [abierto, setAbierto] = useState(false);
  if (!perfil) return null;

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Tu cuenta"
        onPress={() => setAbierto(true)}
        style={({ pressed }) => [estilos.circulo, pressed && estilos.apretado]}
      >
        <Text style={estilos.iniciales}>{iniciales(perfil.jugador.nombre, perfil.jugador.apellido)}</Text>
      </Pressable>
      <MenuDeLaCuenta visible={abierto} onCerrar={() => setAbierto(false)} />
    </>
  );
}

function MenuDeLaCuenta({ visible, onCerrar }: { visible: boolean; onCerrar: () => void }) {
  const { sesion, perfil, perfiles, cuenta, cerrarSesion } = useSesion();
  const { bottom } = useSafeAreaInsets();
  if (!sesion || !perfil) return null;

  const nombre = `${perfil.jugador.nombre} ${perfil.jugador.apellido}`;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCerrar} statusBarTranslucent>
      <KeyboardAvoidingView behavior="padding" style={estilos.fondo}>
        {/* Tocar afuera cierra, como en la web. */}
        <Pressable accessibilityLabel="Cerrar el menú" style={StyleSheet.absoluteFill} onPress={onCerrar} />
        <View style={[estilos.hoja, { paddingBottom: bottom + 24 }]} accessibilityViewIsModal>
          <View style={estilos.asa} />
          <View style={estilos.cabecera}>
            <View style={[estilos.circulo, estilos.circuloGrande]}>
              <Text style={[estilos.iniciales, estilos.inicialesGrandes]}>
                {iniciales(perfil.jugador.nombre, perfil.jugador.apellido)}
              </Text>
            </View>
            <View style={estilos.quien}>
              <Text style={estilos.nombre} numberOfLines={1} accessibilityRole="header">
                {nombre}
              </Text>
              <Text style={estilos.email} numberOfLines={1}>
                {sesion.usuario.email}
              </Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Cerrar" onPress={onCerrar} style={estilos.cerrar}>
              <View style={[estilos.cruz, estilos.cruzA]} />
              <View style={[estilos.cruz, estilos.cruzB]} />
            </Pressable>
          </View>

          <TuTelefono telefonoDeLaCuenta={cuenta.data?.usuario.telefono ?? null} />

          {perfiles.length > 1 && (
            <Boton
              texto="Cambiar de circuito"
              onPress={() => {
                onCerrar();
                router.push('/circuitos');
              }}
            />
          )}
          <Boton
            texto="Cerrar sesión"
            onPress={() => {
              onCerrar();
              void cerrarSesion();
            }}
          />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// El número que tiene en este circuito, que puede cambiar: queda en su cuenta y pasa a todos sus
// perfiles (decisión 177), y si sus rivales lo ven (decisión 128).
function TuTelefono({ telefonoDeLaCuenta }: { telefonoDeLaCuenta: string | null }) {
  const partidos = useMisPartidos();
  const mostrar = useMostrarTelefono();
  const pasar = usePasarTelefono();
  const guardar = useGuardarTelefono();
  const cliente = useQueryClient();
  const actual = partidos.data?.miTelefono.numero ?? telefonoDeLaCuenta;
  const [editando, setEditando] = useState(false);
  const [texto, setTexto] = useState(actual ?? '');
  const [problema, setProblema] = useState<string | null>(null);

  const visible = partidos.data?.miTelefono.mostrar !== false;

  function empezar() {
    setTexto(actual ?? '');
    setProblema(null);
    guardar.reset();
    setEditando(true);
  }

  function enviar() {
    const validado = telefonoDeLaCuentaSchema.safeParse({ telefono: texto });
    if (!validado.success) {
      setProblema(validado.error.issues[0]?.message ?? 'Revisá el número');
      return;
    }
    setProblema(null);
    guardar.mutate(validado.data, {
      onSuccess: () => {
        setEditando(false);
        // El número del perfil cambió: Cuándo juego lo vuelve a pedir.
        void cliente.invalidateQueries({ queryKey: ['mis-partidos'] });
      },
    });
  }

  const error =
    problema ??
    (guardar.error instanceof ErrorApi
      ? (Object.values(guardar.error.campos)[0] ?? 'No pudimos guardar el teléfono. Probá de nuevo.')
      : guardar.error
        ? 'No pudimos guardar el teléfono. Probá de nuevo.'
        : null);

  return (
    <View style={estilos.telefono}>
      <View style={estilos.filaTitulo}>
        <Text style={estilos.titulo}>Tu teléfono</Text>
        {!editando && (
          <Pressable accessibilityRole="button" hitSlop={12} onPress={empezar}>
            <Text style={estilos.enlace}>{actual ? 'Cambiar' : 'Cargarlo'}</Text>
          </Pressable>
        )}
      </View>

      {editando ? (
        <>
          <Campo
            rotulo="Número de celular"
            value={texto}
            onChangeText={setTexto}
            keyboardType="phone-pad"
            autoComplete="tel"
            placeholder="Ej.: 299 412 3456"
            autoFocus
            onSubmitEditing={enviar}
          />
          {error && <Text style={estilos.error}>{error}</Text>}
          <View style={estilos.botones}>
            <View style={estilos.boton}>
              <Boton
                texto={guardar.isPending ? 'Guardando…' : 'Guardar el teléfono'}
                variante="principal"
                disabled={guardar.isPending}
                onPress={enviar}
              />
            </View>
            <View style={estilos.boton}>
              <Boton texto="Cancelar" onPress={() => setEditando(false)} />
            </View>
          </View>
        </>
      ) : (
        <Text style={[estilos.numero, !actual && estilos.sinNumero]}>{actual ?? 'Todavía no lo cargaste'}</Text>
      )}

      <Text style={estilos.ayuda}>
        La organización lo usa para contactarte ante cualquier inconveniente, y tus rivales, para escribirte por un partido que
        todavía no jugaron.
      </Text>

      {/* El circuito que lo sumó por email no lo tiene hasta que se lo pase (decisión 230). */}
      {partidos.data?.miTelefono.sinPasar && !editando && (
        <>
          <Text style={estilos.ayuda}>Este circuito te sumó con tu email y no tiene el teléfono de tu cuenta.</Text>
          <Boton texto="Pasarle mi teléfono" disabled={pasar.isPending} onPress={() => pasar.mutate({ pasar: true })} />
        </>
      )}
      {pasar.error && <Text style={estilos.error}>No pudimos pasárselo. Probá de nuevo.</Text>}

      {partidos.data?.miTelefono.cargado && (
        <View style={estilos.interruptor}>
          <Text style={estilos.textoInterruptor}>Mostrárselo a mis rivales</Text>
          <Switch
            accessibilityLabel="Mostrárselo a mis rivales"
            value={visible}
            disabled={mostrar.isPending}
            onValueChange={(valor) => mostrar.mutate({ mostrar: valor })}
            // Prendido, lima con la bolita noche; apagado, gris con la bolita papel (design.md §6).
            trackColor={{ true: colores.lona, false: colores.pizarra400 }}
            thumbColor={visible ? colores.noche : colores.papel}
          />
        </View>
      )}
      {mostrar.error && <Text style={estilos.error}>No pudimos guardar el cambio. Probá de nuevo.</Text>}
    </View>
  );
}

const estilos = StyleSheet.create({
  circulo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colores.bordeNoche,
    backgroundColor: colores.noche2,
  },
  apretado: {
    opacity: 0.7,
  },
  iniciales: {
    fontFamily: fuentes.sans[600],
    fontSize: 14,
    color: colores.blanco,
  },
  fondo: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(11, 18, 32, 0.55)',
  },
  hoja: {
    gap: 16,
    paddingTop: 10,
    paddingHorizontal: 20,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: colores.papel,
  },
  asa: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colores.linea,
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  circuloGrande: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 0,
    backgroundColor: colores.noche,
  },
  inicialesGrandes: {
    fontSize: 17,
  },
  quien: {
    flex: 1,
    gap: 2,
  },
  nombre: {
    fontFamily: fuentes.display[600],
    fontSize: 21,
    color: colores.noche,
  },
  email: {
    fontFamily: fuentes.sans[400],
    fontSize: 14,
    color: colores.pizarra450,
  },
  cerrar: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radios.tarjeta,
    borderWidth: 1,
    borderColor: colores.linea,
  },
  // La X, con dos rayas: sin una dependencia de íconos.
  cruz: {
    position: 'absolute',
    width: 16,
    height: 2.5,
    borderRadius: 1,
    backgroundColor: colores.noche,
  },
  cruzA: { transform: [{ rotate: '45deg' }] },
  cruzB: { transform: [{ rotate: '-45deg' }] },
  telefono: {
    gap: 10,
    padding: 16,
    borderRadius: radios.tarjeta,
    borderWidth: 1,
    borderColor: colores.linea,
  },
  filaTitulo: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
  },
  titulo: {
    fontFamily: fuentes.sans[600],
    fontSize: 16,
    color: colores.noche,
  },
  enlace: {
    fontFamily: fuentes.sans[600],
    fontSize: 15,
    color: colores.noche,
    textDecorationLine: 'underline',
  },
  numero: {
    fontFamily: fuentes.mono[600],
    fontSize: 22,
    color: colores.noche,
    ...tabular,
  },
  sinNumero: {
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    color: colores.pizarra450,
  },
  ayuda: {
    fontFamily: fuentes.sans[400],
    fontSize: 13,
    lineHeight: 19,
    color: colores.pizarra450,
  },
  botones: {
    flexDirection: 'row',
    gap: 8,
  },
  boton: {
    flex: 1,
  },
  error: {
    fontFamily: fuentes.sans[500],
    fontSize: 15,
    lineHeight: 21,
    color: colores.noche,
  },
  interruptor: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: colores.lineaSuave,
  },
  textoInterruptor: {
    flex: 1,
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    color: colores.noche,
  },
});
