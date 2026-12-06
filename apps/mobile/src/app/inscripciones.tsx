// Inscripciones en curso: docs/pantallas/jugador/inscripciones-en-curso.html, estados 1 a 5. Lo que
// ve quien todavía no juega en ningún circuito (decisión 054): su perfil pendiente no es un circuito,
// pero sí ve en qué quedó su inscripción. Cuando se confirma el pago, el circuito aparece y la app
// pasa sola al inicio.
import { telefonoDeLaCuentaSchema, type AvisoDeInscripcion, type InscripcionEnCurso } from '@setpoint/shared';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { PelotaActualizando, tirarParaActualizar } from '../components/Actualizar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Boton } from '../components/Boton';
import { Campo } from '../components/Campo';
import { Logo } from '../components/Logo';
import { Esqueleto } from '../components/Esqueleto';
import { ErrorDeCarga } from '../features/auth/ErrorDeCarga';
import { useSesion } from '../features/auth/SesionProvider';
import { Marca, Reloj, Vence } from '../features/cuenta/piezas';
import { Pagar } from '../features/cuenta/Pagar';
import { useGuardarTelefono } from '../features/cuenta/useGuardarTelefono';
import { ErrorApi } from '../lib/api';
import { colores, fuentes, medidas, radios, tabular } from '../lib/tokens';

export default function Inscripciones() {
  const { sesion, cuenta, avisos, descartarAviso, cerrarSesion } = useSesion();
  if (!sesion) return null;

  const aviso = avisos[0];
  const enCurso = cuenta.data?.enCurso ?? [];

  return (
    <SafeAreaView style={estilos.pantalla}>
      <ScrollView
        contentContainerStyle={estilos.contenido}
        refreshControl={tirarParaActualizar(cuenta.isRefetching, () => void cuenta.refetch())}
      >
        <View style={estilos.marca}>
          <Logo />
          <Text style={estilos.nombreMarca}>Setpoint</Text>
        </View>

        {cuenta.isPending && <Esqueleto forma="tarjeta" />}
        {cuenta.error && !cuenta.data && (
          <ErrorDeCarga error={cuenta.error} que="tus inscripciones" onReintentar={() => void cuenta.refetch()} />
        )}

        {cuenta.data &&
          (aviso ? (
            <AvisoUnico aviso={aviso} onEntendido={() => descartarAviso(aviso.inscripcionId)} />
          ) : enCurso.length > 0 ? (
            <>
              <View style={estilos.encabezado}>
                <Text style={estilos.titulo}>Tus inscripciones</Text>
                <Text style={estilos.bajada}>
                  Todavía no jugás en ningún circuito. Cuando se confirme una inscripción, el circuito aparece acá.
                </Text>
              </View>
              {enCurso.map((inscripcion) => (
                <Tarjeta key={inscripcion.inscripcionId} inscripcion={inscripcion} />
              ))}
            </>
          ) : (
            <>
              <View style={[estilos.encabezado, estilos.encabezadoVacio]}>
                <Text style={estilos.titulo}>Todavía no jugás en ningún circuito</Text>
                <Text style={estilos.bajada}>
                  Inscribite desde el link que comparte tu organización. Cuando se confirme la inscripción, entrás a tu circuito
                  desde acá, con este mismo email.
                </Text>
              </View>
              <View style={estilos.caja}>
                <Text style={estilos.textoCaja}>
                  Mirar el ranking, las zonas y los cuadros no necesita cuenta: se abren desde el link que comparte la organización.
                </Text>
              </View>
              <TuTelefono guardado={cuenta.data.usuario.telefono} />
            </>
          ))}

        {/* El aviso único termina en "Entendido": no lleva "Cerrar sesión" abajo. */}
        {!(cuenta.data && aviso) && (
          <View style={estilos.pie}>
            <Boton texto="Cerrar sesión" onPress={cerrarSesion} />
            <Text style={estilos.cuenta}>Entraste como {sesion.usuario.email}</Text>
          </View>
        )}
      </ScrollView>
      <PelotaActualizando visible={cuenta.isRefetching} sobre="claro" />
    </SafeAreaView>
  );
}

// 1 a 3 · Una inscripción en curso: en revisión, aprobada o reservando. Y en la lista de espera, que
// la referencia no dibuja (decisión 132): el puesto va en la marca, y no hay nada que hacer hasta que
// le toque.
function Tarjeta({ inscripcion }: { inscripcion: InscripcionEnCurso }) {
  return (
    <View style={estilos.tarjeta}>
      <Marca inscripcion={inscripcion} />
      <View style={estilos.datos}>
        <Text style={estilos.edicion}>
          {inscripcion.torneo} · {inscripcion.categoria}
        </Text>
        <Text style={estilos.circuito}>{inscripcion.organizacion.nombre}</Text>
      </View>

      {inscripcion.estado === 'solicitada' && (
        <Text style={estilos.textoTarjeta}>Tu solicitud está en revisión. Te avisamos cuando la organización la apruebe.</Text>
      )}
      {inscripcion.estado === 'aprobada' && (
        <>
          <Text style={estilos.textoTarjeta}>La organización aprobó tu solicitud. Pagá para confirmar tu lugar.</Text>
          <Pagar inscripcion={inscripcion} />
          <View style={estilos.reloj}>
            <Reloj />
            <Text style={estilos.textoReloj}>Te guardamos el lugar unos minutos desde que tocás Pagar.</Text>
          </View>
        </>
      )}
      {inscripcion.listaDeEspera && (
        <Text style={estilos.textoTarjeta}>
          No pagás nada ahora. Si se libera un lugar y te toca, te llega un email y tenés{' '}
          <Text style={estilos.numero}>{inscripcion.listaDeEspera.horas}</Text> horas para pagar.
        </Text>
      )}
      {inscripcion.estado === 'reservando' && (
        <>
          {inscripcion.reservaVence && (
            <Text style={estilos.textoTarjeta}>
              Tenés un lugar reservado <Vence iso={inscripcion.reservaVence} />.
            </Text>
          )}
          <Pagar inscripcion={inscripcion} />
        </>
      )}
    </View>
  );
}

// Su teléfono, para que la organización lo pueda contactar (decisión 177). Queda en la cuenta y,
// cuando entra a un circuito, pasa a su perfil y gana sobre el que haya cargado la organización.
function TuTelefono({ guardado }: { guardado: string | null }) {
  const guardar = useGuardarTelefono();
  const [editando, setEditando] = useState(!guardado);
  const [telefono, setTelefono] = useState(guardado ?? '');
  const [error, setError] = useState<string | null>(null);

  function enviar() {
    const datos = telefonoDeLaCuentaSchema.safeParse({ telefono });
    if (!datos.success) {
      setError(datos.error.issues[0]?.message ?? 'Revisá el número');
      return;
    }
    setError(null);
    guardar.mutate(datos.data, {
      onSuccess: () => setEditando(false),
      onError: (e) => {
        if (e instanceof ErrorApi && e.codigo === 'SIN_CONEXION') {
          setError('No pudimos conectarnos. Revisá tu conexión y probá de nuevo.');
        } else {
          setError((e instanceof ErrorApi && e.campos.telefono) || 'No pudimos guardarlo. Probá de nuevo.');
        }
      },
    });
  }

  function cancelar() {
    setTelefono(guardado ?? '');
    setError(null);
    setEditando(false);
  }

  return (
    <View style={estilos.tarjeta}>
      <View style={estilos.datos}>
        <Text style={estilos.tituloTelefono}>Tu teléfono</Text>
        <Text style={estilos.textoTarjeta}>
          Es muy importante que la organización pueda contactarte ante cualquier inconveniente con un partido. Cuando entres a tu
          circuito, queda en tu perfil, aunque la organización tenga otro número cargado.
        </Text>
      </View>

      {editando ? (
        <>
          <Campo
            rotulo="Número de celular"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            placeholder="Ej.: 299 412 3456"
            value={telefono}
            onChangeText={setTelefono}
            onSubmitEditing={enviar}
            returnKeyType="done"
            maxLength={30}
          />
          {error && (
            <Text style={estilos.error} accessibilityLiveRegion="polite">
              {error}
            </Text>
          )}
          <Boton
            texto={guardar.isPending ? 'Guardando…' : 'Guardar el teléfono'}
            variante="organizador"
            disabled={guardar.isPending}
            onPress={enviar}
          />
          {guardado && (
            <Pressable accessibilityRole="button" onPress={cancelar} hitSlop={12}>
              <Text style={estilos.enlace}>Cancelar</Text>
            </Pressable>
          )}
        </>
      ) : (
        <View style={estilos.filaTelefono}>
          <Text style={estilos.telefono}>{guardado}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Cambiar el teléfono" onPress={() => setEditando(true)} hitSlop={12}>
            <Text style={estilos.enlace}>Cambiar</Text>
          </Pressable>
        </View>
      )}
      <Text style={estilos.textoReloj}>Tus rivales lo ven solo para escribirte por un partido que todavía no jugaron.</Text>
    </View>
  );
}

// 5 · Una solicitud no aprobada o una reserva vencida, una sola vez.
function AvisoUnico({ aviso, onEntendido }: { aviso: AvisoDeInscripcion; onEntendido: () => void }) {
  const torneo = `${aviso.torneo} · ${aviso.categoria}`;
  return (
    <>
      <View style={[estilos.encabezado, estilos.encabezadoVacio]}>
        <Text style={estilos.titulo}>
          {aviso.motivo === 'no_aprobada' ? 'La organización no aprobó tu solicitud' : 'Venció tu reserva'}
        </Text>
        <Text style={estilos.bajada}>
          {aviso.motivo === 'no_aprobada'
            ? `Para ${torneo}, de ${aviso.organizacion.nombre}. No tenés que hacer nada más: no se te cobró.`
            : `En ${torneo}, de ${aviso.organizacion.nombre}. No llegaste a pagar a tiempo y el lugar se liberó. Si quedan lugares, podés inscribirte de nuevo desde el link del torneo.`}
        </Text>
      </View>
      <View style={estilos.pie}>
        <Boton texto="Entendido" variante="organizador" onPress={onEntendido} />
      </View>
    </>
  );
}

const estilos = StyleSheet.create({
  numero: {
    fontFamily: fuentes.mono[500],
    color: colores.noche,
    ...tabular,
  },
  pantalla: {
    flex: 1,
    backgroundColor: colores.niebla,
  },
  contenido: {
    flexGrow: 1,
    paddingHorizontal: medidas.margen,
    paddingTop: 24,
    paddingBottom: 24,
    gap: 20,
  },
  marca: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  nombreMarca: {
    fontFamily: fuentes.sans[600],
    fontSize: 16,
    letterSpacing: -0.24,
    color: colores.noche,
  },
  encabezado: {
    gap: 10,
    paddingTop: 10,
  },
  encabezadoVacio: {
    gap: 12,
    paddingTop: 40,
  },
  titulo: {
    fontFamily: fuentes.display[600],
    fontSize: 30,
    lineHeight: 33,
    letterSpacing: -0.6,
    color: colores.noche,
  },
  bajada: {
    fontFamily: fuentes.sans[400],
    fontSize: 16,
    lineHeight: 23,
    color: colores.pizarra500,
  },
  tarjeta: {
    borderWidth: 1,
    backgroundColor: colores.papel,
    borderColor: colores.linea,
    borderRadius: radios.tarjeta,
    padding: 18,
    gap: 14,
  },
  datos: {
    gap: 4,
  },
  edicion: {
    fontFamily: fuentes.sans[600],
    fontSize: 22,
    letterSpacing: -0.55,
    color: colores.noche,
  },
  circuito: {
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    color: colores.pizarra500,
  },
  textoTarjeta: {
    fontFamily: fuentes.sans[400],
    fontSize: 16,
    lineHeight: 23,
    color: colores.pizarra700,
  },
  reloj: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  textoReloj: {
    flex: 1,
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    lineHeight: 21,
    color: colores.pizarra500,
  },
  caja: {
    backgroundColor: colores.niebla,
    borderRadius: radios.control,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  textoCaja: {
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    lineHeight: 21,
    color: colores.pizarra700,
  },
  texto: {
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    lineHeight: 22,
    color: colores.pizarra700,
  },
  tituloTelefono: {
    fontFamily: fuentes.sans[600],
    fontSize: 19,
    letterSpacing: -0.4,
    color: colores.noche,
  },
  filaTelefono: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  telefono: {
    fontFamily: fuentes.mono[500],
    fontSize: 20,
    color: colores.noche,
    ...tabular,
  },
  enlace: {
    fontFamily: fuentes.sans[500],
    fontSize: 15,
    color: colores.noche,
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
  // Los errores van en noche, no en rojo: el rojo es solo vencimiento (decisión 099).
  error: {
    fontFamily: fuentes.sans[500],
    fontSize: 15,
    lineHeight: 21,
    color: colores.noche,
  },
  pie: {
    marginTop: 'auto',
    gap: 12,
  },
  cuenta: {
    fontFamily: fuentes.sans[400],
    fontSize: 15,
    color: colores.pizarra500,
    textAlign: 'center',
  },
});
