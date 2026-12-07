import { setBienTerminado, type SistemaDeJuego } from '@setpoint/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { colores, fuentes, radios, tabular } from '../../lib/tokens';
import { esSuperTieBreak, filasVisibles, gamesDelSet, type FilaDeSet } from './sets';

type Props = {
  sistema: SistemaDeJuego;
  filas: FilaDeSet[];
  rival: string;
  onCambiar: (indice: number, cambio: Partial<FilaDeSet>) => void;
};

// Hasta dónde llegan los botones: un set termina 7-6 como máximo; el super tie-break, sin
// diferencia, en sus puntos más uno (02-dominio §5). Escribiendo se puede poner otra cosa, y la
// validación de siempre dice qué está mal.
function tope(sistema: SistemaDeJuego, indice: number) {
  return esSuperTieBreak(sistema, indice) ? sistema.puntosSuperTieBreak + 1 : sistema.gamesPorSet + 1;
}

const numero = (texto: string) => (/^\d{1,2}$/.test(texto) ? Number(texto) : null);

// Los games de cada set, en vertical (decisión 183): una tarjeta por set, con el jugador arriba y
// el rival abajo, y cada uno con − y + para no depender del teclado. El número también se escribe.
// Las tarjetas aparecen a medida que hacen falta (sets.ts).
export function GrillaDeSets({ sistema, filas, rival, onCambiar }: Props) {
  const visibles = filasVisibles(sistema, filas);
  return (
    <View style={estilos.grilla}>
      {Array.from({ length: visibles }, (_, i) => {
        const nombre = esSuperTieBreak(sistema, i) ? 'Super tie-break' : `Set ${i + 1}`;
        const fila = filas[i] ?? { mios: '', suyos: '' };
        const [mios, suyos] = gamesDelSet(fila) ?? [null, null];
        // Con los dos números, el set está bien terminado o no (decisión 188): en lima el ganador,
        // o la tarjeta entera en rojo hasta que el resultado sea uno que se puede cargar.
        const cargado = mios !== null && suyos !== null;
        const definido = cargado && setBienTerminado(sistema, i, mios, suyos);
        const invalido = cargado && !definido;
        const gane = definido && mios > suyos;
        const maximo = tope(sistema, i);
        return (
          <View key={i} style={[estilos.set, invalido && estilos.setInvalido]}>
            <View style={estilos.encabezado}>
              <Text style={estilos.nombre}>{nombre}</Text>
              {definido && <Text style={estilos.quien}>{gane ? 'lo ganaste vos' : `lo ganó ${rival}`}</Text>}
              {invalido && <Text style={estilos.quienInvalido}>todavía no es un set terminado</Text>}
            </View>
            <Lado
              quien="Vos"
              rotulo={`${nombre}, tus games`}
              valor={fila.mios}
              maximo={maximo}
              gano={definido && gane}
              onCambiar={(texto) => onCambiar(i, { mios: texto })}
            />
            <Lado
              quien={rival}
              rotulo={`${nombre}, games de ${rival}`}
              valor={fila.suyos}
              maximo={maximo}
              gano={definido && !gane}
              onCambiar={(texto) => onCambiar(i, { suyos: texto })}
            />
          </View>
        );
      })}
    </View>
  );
}

type PropsLado = {
  quien: string;
  rotulo: string;
  valor: string;
  maximo: number;
  gano: boolean;
  onCambiar: (texto: string) => void;
};

function Lado({ quien, rotulo, valor, maximo, gano, onCambiar }: PropsLado) {
  const [enfocado, setEnfocado] = useState(false);
  // Vacío se ve y se cuenta como 0 (sets.ts).
  const actual = valor === '' ? 0 : numero(valor);
  // Desde vacío, + pone 1; − no hace nada, porque ya está en 0.
  const sumar = () => onCambiar(String(Math.min(maximo, (actual ?? 0) + 1)));
  const restar = () => onCambiar(String(Math.max(0, (actual ?? 1) - 1)));

  return (
    <View style={[estilos.lado, gano && estilos.ladoGanador]}>
      <Text style={[estilos.quienJuega, gano && estilos.quienGano]} numberOfLines={1}>
        {quien}
      </Text>
      <Boton signo="−" rotulo={`Restar un game. ${rotulo}`} onPress={restar} disabled={actual === 0} />
      <TextInput
        accessibilityLabel={rotulo}
        value={valor}
        // Solo dígitos: el teclado numérico igual deja pegar otra cosa.
        onChangeText={(texto) => onCambiar(texto.replace(/\D/g, '').slice(0, 2))}
        keyboardType="number-pad"
        maxLength={2}
        selectTextOnFocus
        placeholder="0"
        placeholderTextColor={colores.noche}
        onFocus={() => setEnfocado(true)}
        onBlur={() => setEnfocado(false)}
        style={[estilos.valor, enfocado && estilos.valorEnfocado]}
      />
      <Boton signo="+" rotulo={`Sumar un game. ${rotulo}`} onPress={sumar} disabled={actual === maximo} />
    </View>
  );
}

function Boton({ signo, rotulo, onPress, disabled }: { signo: string; rotulo: string; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={rotulo}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [estilos.boton, pressed && estilos.botonApretado, disabled && estilos.botonApagado]}
    >
      <Text style={estilos.signo}>{signo}</Text>
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  grilla: { gap: 12 },
  set: {
    gap: 4,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 8,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colores.linea,
    backgroundColor: colores.papel,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 8,
    paddingHorizontal: 4,
    paddingBottom: 4,
  },
  nombre: { fontFamily: fuentes.sans[600], fontSize: 16, color: colores.noche },
  quien: { fontFamily: fuentes.sans[400], fontSize: 13, color: colores.pizarra450 },
  // Un set cargado que no puede terminar así: rojo hasta que se corrige (decisión 188).
  setInvalido: { borderColor: colores.rojo, backgroundColor: colores.rojoFondo },
  quienInvalido: { flexShrink: 1, textAlign: 'right', fontFamily: fuentes.sans[500], fontSize: 13, color: colores.rojoTexto },
  lado: {
    minHeight: 58,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 10,
    paddingRight: 4,
    borderRadius: radios.tarjeta,
  },
  // Quien gana el set, en lima claro como la celda ganada de la zona.
  ladoGanador: { backgroundColor: colores.lonaFondo },
  quienJuega: { flex: 1, fontFamily: fuentes.sans[400], fontSize: 16, color: colores.noche },
  quienGano: { fontFamily: fuentes.sans[600] },
  boton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radios.tarjeta,
    borderWidth: 1,
    borderColor: colores.bordeCampo,
    backgroundColor: colores.papel,
  },
  botonApretado: { backgroundColor: colores.lineaSuave },
  botonApagado: { opacity: 0.4 },
  signo: { fontFamily: fuentes.sans[600], fontSize: 22, color: colores.noche },
  valor: {
    width: 48,
    height: 48,
    textAlign: 'center',
    borderRadius: radios.control,
    fontFamily: fuentes.mono[600],
    fontSize: 24,
    color: colores.noche,
    ...tabular,
  },
  // Escribiendo, el número lleva el borde de 2px noche del Campo (design.md §6).
  valorEnfocado: { borderWidth: 2, borderColor: colores.noche, backgroundColor: colores.papel },
});
